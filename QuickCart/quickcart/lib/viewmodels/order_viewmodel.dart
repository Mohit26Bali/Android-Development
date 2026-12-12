import 'package:flutter/foundation.dart';

import '../models/order_response.dart';
import '../services/api_service.dart';

class OrderViewModel extends ChangeNotifier {
  final ApiService _apiService = ApiService();

  // Order placement state
  bool _isLoading = false;
  String? _errorMessage;
  PlaceOrderResponse? _orderResponse;

  bool get isLoading => _isLoading;
  String? get errorMessage => _errorMessage;
  PlaceOrderResponse? get orderResponse => _orderResponse;

  // Order history state
  bool _isHistoryLoading = false;
  String? _historyErrorMessage;
  List<OrderResponse> _orders = [];

  bool get isHistoryLoading => _isHistoryLoading;
  String? get historyErrorMessage => _historyErrorMessage;
  List<OrderResponse> get orders => _orders;

  // Admin order detail state
  bool _isAdminDetailLoading = false;
  String? _adminDetailErrorMessage;
  OrderResponse? _selectedAdminOrder;

  bool get isAdminDetailLoading => _isAdminDetailLoading;
  String? get adminDetailErrorMessage => _adminDetailErrorMessage;
  OrderResponse? get selectedAdminOrder => _selectedAdminOrder;

  // Admin status update state
  bool _isStatusUpdating = false;

  bool get isStatusUpdating => _isStatusUpdating;

  // Individual order details state
  bool _isDetailLoading = false;
  String? _detailErrorMessage;
  OrderResponse? _selectedOrder;

  bool get isDetailLoading => _isDetailLoading;
  String? get detailErrorMessage => _detailErrorMessage;
  OrderResponse? get selectedOrder => _selectedOrder;

  // Admin order management state
  bool _isAdminOrdersLoading = false;
  String? _adminOrdersErrorMessage;
  List<OrderResponse> _allOrders = [];

  bool get isAdminOrdersLoading => _isAdminOrdersLoading;
  String? get adminOrdersErrorMessage => _adminOrdersErrorMessage;
  List<OrderResponse> get allOrders => _allOrders;

  // PLACE NEW ORDER
  Future<bool> placeOrder() async {
    _isLoading = true;
    _errorMessage = null;
    _orderResponse = null;
    notifyListeners();

    try {
      _orderResponse = await _apiService.placeOrder();
      return true;
    } catch (e) {
      _errorMessage = e.toString();
      return false;
    } finally {
      _isLoading = false;
      notifyListeners();
    }
  }

  // FETCH CUSTOMER ORDER HISTORY
  Future<void> loadOrderHistory() async {
    _isHistoryLoading = true;
    _historyErrorMessage = null;
    notifyListeners();

    try {
      _orders = await _apiService.fetchCustomerOrders();
    } catch (e) {
      _historyErrorMessage = e.toString();
    } finally {
      _isHistoryLoading = false;
      notifyListeners();
    }
  }

  // CLEAR ORDER PLACEMENT STATE
  void clearOrderState() {
    _errorMessage = null;
    _orderResponse = null;
    _isLoading = false;
    notifyListeners();
  }

  // FETCH INDIVIDUAL CUSTOMER ORDER
  Future<void> loadOrderDetails(int orderId) async {
    _isDetailLoading = true;
    _detailErrorMessage = null;
    _selectedOrder = null;
    notifyListeners();

    try {
      _selectedOrder = await _apiService.fetchCustomerOrder(orderId);
    } catch (e) {
      _detailErrorMessage = e.toString();
    } finally {
      _isDetailLoading = false;
      notifyListeners();
    }
  }

  // FETCH ALL ORDERS - ADMIN ONLY
  Future<void> loadAllOrders() async {
    _isAdminOrdersLoading = true;
    _adminOrdersErrorMessage = null;
    notifyListeners();

    try {
      _allOrders = await _apiService.fetchAllOrders();
    } catch (e) {
      _adminOrdersErrorMessage = e.toString();
    } finally {
      _isAdminOrdersLoading = false;
      notifyListeners();
    }
  }

  // FETCH AN ORDER FOR ADMIN REVIEW
  Future<void> loadAdminOrderDetails(int orderId) async {
    _isAdminDetailLoading = true;
    _adminDetailErrorMessage = null;
    _selectedAdminOrder = null;
    notifyListeners();

    try {
      _selectedAdminOrder = await _apiService.fetchAdminOrder(orderId);
    } catch (e) {
      _adminDetailErrorMessage = e.toString();
    } finally {
      _isAdminDetailLoading = false;
      notifyListeners();
    }
  }

  // UPDATE ORDER STATUS AND REFRESH THE ADMIN DASHBOARD
  Future<bool> updateAdminOrderStatus({
    required int orderId,
    required String status,
  }) async {
    _isStatusUpdating = true;
    _adminDetailErrorMessage = null;
    notifyListeners();

    try {
      _selectedAdminOrder = await _apiService.updateOrderStatus(
        orderId: orderId,
        status: status,
      );
      await loadAllOrders();
      return true;
    } catch (e) {
      _adminDetailErrorMessage = e.toString();
      return false;
    } finally {
      _isStatusUpdating = false;
      notifyListeners();
    }
  }
}
