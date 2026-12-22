import '../services/household_service.dart';
import '../services/task_service.dart';
import 'add_member_viewmodel.dart';
import 'household_viewmodel.dart';
import 'task_details_viewmodel.dart';
import 'tasks_viewmodel.dart';

/// Builds the SHORT-LIVED view models that individual pages and sheets own (a details page, a form sheet...).
/// It holds the services, so screens never import or touch the service layer: they ask this factory, passing the shared
/// view models the new one depends on. The long-lived view models are built once in main.dart.
class ViewModelFactory {
  final TaskService _tasks;
  final HouseholdService _household;
  ViewModelFactory(this._tasks, this._household);

  TaskDetailsViewModel taskDetails(TasksViewModel tasks, int taskId) => TaskDetailsViewModel(_tasks, tasks, taskId);
  AddMemberViewModel addMember(HouseholdViewModel household) => AddMemberViewModel(_household, household);
}
