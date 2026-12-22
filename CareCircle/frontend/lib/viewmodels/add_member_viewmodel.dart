import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../services/household_service.dart';
import '../utils/constants.dart';
import 'household_viewmodel.dart';

/// The "Add a family member" sheet: avatar, colour and grown-up switch live here; the typed name, role and PIN are passed to [save].
/// A grown-up adds members; the new person can then sign in with their own PIN.
class AddMemberViewModel extends ChangeNotifier {
  final HouseholdService _service;
  final HouseholdViewModel _household;
  AddMemberViewModel(this._service, this._household);

  static const adultRoles = ['Mum', 'Dad', 'Gran', 'Grandpa', 'Aunt', 'Uncle'];

  String emoji = '🌟';
  String color = '#64B5F6';
  bool adult = false;
  bool busy = false;
  Map<String, String> serverErrors = {};
  String? error;

  void setEmoji(String e) { emoji = e; notifyListeners(); }
  void setColor(String c) { color = c; notifyListeners(); }
  void setAdult(bool v) { adult = v; notifyListeners(); }

  /// Picking a role chip also sets whether that role is a grown-up (still changeable with the switch).
  void pickRole(String role) { adult = adultRoles.contains(role); notifyListeners(); }

  /// True when the member was added. Otherwise [error] (and [serverErrors] per field) explain why.
  Future<bool> save({required String name, required String role, required String pin}) async {
    error = null;
    serverErrors = {};
    if (name.trim().isEmpty) return _fail('Enter a name');
    if (role.trim().isEmpty) return _fail('Pick or type a role (like Gran)');
    if (!RegExp('^\\d{$pinLength}\$').hasMatch(pin)) return _fail('The PIN must be $pinLength digits');
    busy = true;
    notifyListeners();
    try {
      await _service.addMember(name: name, roleLabel: role, adult: adult, avatarEmoji: emoji, color: color, pin: pin);
      await _household.load();
      busy = false;
      notifyListeners();
      return true;
    } on ApiException catch (e) {
      busy = false;
      serverErrors = e.fieldErrors;
      error = e.fieldErrors.isEmpty ? e.message : e.fieldErrors.values.first;
      notifyListeners();
      return false;
    }
  }

  bool _fail(String message) {
    error = message;
    notifyListeners();
    return false;
  }
}
