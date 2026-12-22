import 'package:flutter/rendering.dart';
import 'package:material_ui/material_ui.dart';

/// A tap target with PRESS FEEDBACK, SCREEN-READER SEMANTICS and a MINIMUM TOUCH AREA.
///  - Press feedback: while a finger is down the child shrinks slightly, then springs back on release or when the touch turns
///    into a scroll. Skipped when the system asks for reduced motion.
///  - Semantics: announced as a button. Give [label] for icon-only or emoji-only targets (it replaces whatever the child would
///    read out); text targets read their own text. [selected] is announced for choice chips, tabs and swatches.
///  - Touch area: the tappable area is at least 44 x 44 logical pixels even when the drawn child is smaller (the child's look and
///    layout do not change, only its hit area grows, like Material's own icon buttons).
class PressScale extends StatefulWidget {
  final VoidCallback? onTap;
  final HitTestBehavior? behavior;
  final double pressedScale;
  final String? label;
  final bool? selected;
  final Widget child;
  const PressScale({super.key, required this.onTap, required this.child, this.behavior, this.pressedScale = .96, this.label, this.selected});

  @override
  State<PressScale> createState() => _PressScaleState();
}

class _PressScaleState extends State<PressScale> {
  bool _down = false;

  void _set(bool v) {
    if (_down != v && mounted) setState(() => _down = v);
  }

  @override
  Widget build(BuildContext context) {
    if (widget.onTap == null) return widget.child; // disabled: no feedback
    final calm = MediaQuery.disableAnimationsOf(context);
    return MinTapTarget(
      child: Semantics(
        button: true,
        enabled: true,
        selected: widget.selected,
        label: widget.label,
        excludeSemantics: widget.label != null,
        child: GestureDetector(
          behavior: widget.behavior,
          onTapDown: (_) => _set(true),
          onTapUp: (_) => _set(false),
          onTapCancel: () => _set(false),
          onTap: widget.onTap,
          child: AnimatedScale(
            scale: _down && !calm ? widget.pressedScale : 1,
            duration: Duration(milliseconds: _down ? 70 : 220),
            curve: _down ? Curves.easeOut : Curves.easeOutBack, // quick squeeze, springy release
            child: widget.child,
          ),
        ),
      ),
    );
  }
}

/// Grows the HIT AREA of a small child to at least [minSize] without changing how the child is drawn or laid out. The child is
/// centred in a box of at least that size; a touch in the extra margin is forwarded to the child's centre.
class MinTapTarget extends SingleChildRenderObjectWidget {
  final double minSize;
  const MinTapTarget({super.key, this.minSize = 44, super.child});

  @override
  RenderObject createRenderObject(BuildContext context) => _RenderMinTapTarget(minSize);

  @override
  void updateRenderObject(BuildContext context, RenderObject renderObject) => (renderObject as _RenderMinTapTarget).minSize = minSize;
}

class _RenderMinTapTarget extends RenderShiftedBox {
  _RenderMinTapTarget(this._minSize) : super(null);

  double _minSize;
  set minSize(double v) {
    if (v == _minSize) return;
    _minSize = v;
    markNeedsLayout();
  }

  @override
  void performLayout() {
    final c = child;
    if (c == null) {
      size = constraints.constrain(Size(_minSize, _minSize));
      return;
    }
    c.layout(constraints, parentUsesSize: true);
    final childSize = c.size;
    size = constraints.constrain(Size(childSize.width < _minSize ? _minSize : childSize.width, childSize.height < _minSize ? _minSize : childSize.height));
    (c.parentData! as BoxParentData).offset = Alignment.center.alongOffset(Offset(size.width - childSize.width, size.height - childSize.height));
  }

  @override
  bool hitTest(BoxHitTestResult result, {required Offset position}) {
    if (!size.contains(position)) return false;
    final c = child;
    if (c == null) return false;
    final offset = (c.parentData! as BoxParentData).offset;
    final inChild = (offset & c.size).contains(position);
    // A touch in the padding is treated as a touch at the child's centre.
    final target = inChild ? position : offset + c.size.center(Offset.zero);
    return result.addWithPaintOffset(offset: offset, position: target, hitTest: (r, p) => c.hitTest(r, position: p));
  }
}
