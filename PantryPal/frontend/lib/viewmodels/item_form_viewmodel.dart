import 'package:flutter/foundation.dart';
import '../data/api_client.dart';
import '../models/pantry_draft.dart';
import '../models/pantry_item.dart';
import '../services/pantry_service.dart';
import '../utils/dates.dart';
import '../utils/format.dart';
import 'form_outcome.dart';
import 'pantry_viewmodel.dart';

/// The add/edit item form. Text fields are passed to [save] by the screen; this class owns the other choices (category, unit,
/// expiry), checks the rules, saves through the pantry view model and reports field errors (its own and the server's).
class ItemFormViewModel extends ChangeNotifier {
  final PantryService _service;
  final PantryViewModel _pantry;
  final PantryItem? existing;

  ItemFormViewModel(this._service, this._pantry, {this.existing, PantryDraft? prefill}) {
    final d = existing != null ? PantryDraft.from(existing!) : prefill;
    initialName = d?.name ?? '';
    initialQuantityText = d == null ? '1' : fmtQty(d.quantity);
    initialMinimumText = d?.minimumQuantity == null ? '' : fmtQty(d!.minimumQuantity!);
    category = d?.category ?? 'Other';
    unit = d?.unit ?? 'pcs';
    expiryDate = d?.expiryDate;
  }

  late final String initialName, initialQuantityText, initialMinimumText;
  late String category, unit;
  DateTime? expiryDate;
  bool saving = false;
  Map<String, String> errors = {};

  bool get isEditing => existing != null;
  String? errorFor(String field) => errors[field];

  void setCategory(String c) { category = c; notifyListeners(); }
  void setUnit(String u) { unit = u; notifyListeners(); }
  void setExpiry(DateTime? d) { expiryDate = d; notifyListeners(); }

  /// A quick chip target: today + [days], or null for "None".
  static DateTime? quickDate(int? days) => days == null ? null : dateOnly(DateTime.now().add(Duration(days: days)));

  bool isQuickSelected(int? days) => expiryDate == quickDate(days);

  /// Validates, saves and returns what the screen should show. Backend field errors are mapped onto the form.
  Future<FormOutcome> save({required String name, required String quantityText, required String minimumText}) async {
    final check = _service.checkDraft(name: name, quantityText: quantityText, minimumText: minimumText);
    errors = check.errors;
    if (!check.ok) {
      notifyListeners();
      return FormOutcome(errors: errors);
    }
    saving = true;
    notifyListeners();
    try {
      await _pantry.save(
        PantryDraft(name: name.trim(), category: category, unit: unit, quantity: check.quantity!, minimumQuantity: check.minimum, expiryDate: expiryDate),
        id: existing?.id,
      );
      saving = false;
      notifyListeners();
      return const FormOutcome.success();
    } on ApiException catch (e) {
      saving = false;
      errors = e.fieldErrors;
      notifyListeners();
      return FormOutcome(errors: e.fieldErrors, message: e.fieldErrors.isEmpty ? e.message : null);
    }
  }
}

