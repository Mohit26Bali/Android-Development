// Dev-time helper: builds the launcher-icon sources and the in-app logo from branding/symbol_source.png.
// Run from the frontend folder:  dart run tool/make_icons.dart

//
// Outputs:
//   (Android icon files are then written straight into android/app/src/main/res)
//   branding/icon_legacy.png      1024  green rounded square + jar (used for pre-Android-8 launchers)
//   branding/icon_foreground.png  1024  transparent, jar inside the central ~58% (Android adaptive foreground)
//   assets/branding/logo_symbol.png 512 cleaned transparent jar for the splash and login screens
import 'dart:io';
import 'dart:math' as math;
import 'package:image/image.dart';

const bgR = 0x0B, bgG = 0x66, bgB = 0x41; // deep pantry green, sampled from the supplied icon

void main() {
  final src = decodePng(File('branding/symbol_source.png').readAsBytesSync())!;

  // 1) Clean: the generator left faint semi-transparent specks around the edges. Remove near-invisible pixels.
  for (var y = 0; y < src.height; y++) {
    for (var x = 0; x < src.width; x++) {
      final c = src.getPixel(x, y);
      if (((c >> 24) & 0xFF) < 60) src.setPixel(x, y, 0x00000000);
    }
  }

  // 2) Crop to the artwork's bounding box so padding is predictable.
  var minX = src.width, minY = src.height, maxX = 0, maxY = 0;
  for (var y = 0; y < src.height; y++) {
    for (var x = 0; x < src.width; x++) {
      if (((src.getPixel(x, y) >> 24) & 0xFF) > 0) {
        minX = math.min(minX, x); maxX = math.max(maxX, x);
        minY = math.min(minY, y); maxY = math.max(maxY, y);
      }
    }
  }
  final art = copyCrop(src, minX, minY, maxX - minX + 1, maxY - minY + 1);

  /// Scales the artwork so its larger side is [fraction] of the canvas and centres it.
  void place(Image canvas, double fraction) {
    final target = (canvas.width * fraction).round();
    final scaled = art.width >= art.height
        ? copyResize(art, width: target, interpolation: Interpolation.cubic)
        : copyResize(art, height: target, interpolation: Interpolation.cubic);
    drawImage(canvas, scaled, dstX: (canvas.width - scaled.width) ~/ 2, dstY: (canvas.height - scaled.height) ~/ 2);
  }

  // Adaptive foreground: Android masks the outer ~1/3, so keep the jar well inside (58%).
  final fg = Image(1024, 1024)..fill(0x00000000);
  place(fg, .58);
  File('branding/icon_foreground.png').writeAsBytesSync(encodePng(fg));

  // Legacy icon: rounded square (corner radius ~22%) with the jar at 66%.
  final legacy = Image(1024, 1024)..fill(0x00000000);
  const r = 226.0;
  final bg = getColor(bgR, bgG, bgB, 255);
  for (var y = 0; y < 1024; y++) {
    for (var x = 0; x < 1024; x++) {
      // Distance to the nearest corner circle centre decides whether the pixel is inside the rounded corner.
      final dx = math.max(math.max(r - x, x - (1023 - r)), 0.0);
      final dy = math.max(math.max(r - y, y - (1023 - r)), 0.0);
      if (dx * dx + dy * dy <= r * r) legacy.setPixel(x, y, bg);
    }
  }
  place(legacy, .66);
  File('branding/icon_legacy.png').writeAsBytesSync(encodePng(legacy));

  // In-app logo: tightly cropped, 512px tall.
  File('assets/branding/logo_symbol.png').writeAsBytesSync(encodePng(copyResize(art, height: 512, interpolation: Interpolation.cubic)));
  // 4) Android resources, written straight into the project.
  //    Legacy launchers (< Android 8) use mipmap-*/ic_launcher.png.
  //    Android 8+ uses an adaptive icon: a solid background colour + the foreground layer, masked by the launcher.
  const res = 'android/app/src/main/res';
  const legacySizes = {'mdpi': 48, 'hdpi': 72, 'xhdpi': 96, 'xxhdpi': 144, 'xxxhdpi': 192};
  const fgSizes = {'mdpi': 108, 'hdpi': 162, 'xhdpi': 216, 'xxhdpi': 324, 'xxxhdpi': 432}; // 108dp canvas
  for (final d in legacySizes.keys) {
    final dir = '$res/mipmap-$d';
    Directory(dir).createSync(recursive: true);
    File('$dir/ic_launcher.png').writeAsBytesSync(encodePng(copyResize(legacy, width: legacySizes[d]!, interpolation: Interpolation.cubic)));
    File('$dir/ic_launcher_foreground.png').writeAsBytesSync(encodePng(copyResize(fg, width: fgSizes[d]!, interpolation: Interpolation.cubic)));
  }
  Directory('$res/mipmap-anydpi-v26').createSync(recursive: true);
  File('$res/mipmap-anydpi-v26/ic_launcher.xml').writeAsStringSync('''<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_background"/>
    <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
</adaptive-icon>
''');
  File('$res/values/ic_launcher_background.xml').writeAsStringSync('''<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="ic_launcher_background">#0B6641</color>
</resources>
''');
  stdout.writeln('icons written');
}
