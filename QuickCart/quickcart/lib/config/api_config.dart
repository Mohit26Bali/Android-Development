import 'package:flutter/foundation.dart' show kIsWeb;

// Where the backend is. A browser runs on this computer, so it uses localhost;
// the Android emulator reaches this computer through 10.0.2.2.
const String apiBaseUrl = kIsWeb
    ? 'http://localhost:8080/api'
    : 'http://10.0.2.2:8080/api';
