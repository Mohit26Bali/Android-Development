import '../models/insights.dart';
import '../repositories/insights_repository.dart';

class InsightsService {
  final InsightsRepository _repository = InsightsRepository();

  Future<Insights> get() => _repository.get();
}
