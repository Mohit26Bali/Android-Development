import '../models/pantry_draft.dart';
import '../models/pantry_item.dart';
import '../services/pantry_service.dart';
import 'item_details_viewmodel.dart';
import 'item_form_viewmodel.dart';
import 'pantry_viewmodel.dart';
import 'shopping_viewmodel.dart';

/// Builds the SHORT-LIVED view models that individual pages and sheets own (a details page, a form sheet...).
/// It holds the services, so screens never import or touch the service layer: they ask this factory, passing the shared
/// view models the new one depends on. The long-lived view models are built once in main.dart.
class ViewModelFactory {
  final PantryService _pantry;
  ViewModelFactory(this._pantry);

  ItemDetailsViewModel itemDetails(PantryViewModel pantry, ShoppingViewModel shopping, int itemId) => ItemDetailsViewModel(_pantry, pantry, shopping, itemId);
  ItemFormViewModel itemForm(PantryViewModel pantry, {PantryItem? existing, PantryDraft? prefill}) => ItemFormViewModel(_pantry, pantry, existing: existing, prefill: prefill);
}
