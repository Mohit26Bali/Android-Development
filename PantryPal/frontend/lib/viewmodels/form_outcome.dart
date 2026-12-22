/// What a form's save/submit tells the screen: field errors to show next to inputs, or a message for a snackbar
/// (network problem, 404...). [ok] when there is nothing to show.
class FormOutcome {
  final Map<String, String> errors;
  final String? message;
  const FormOutcome({this.errors = const {}, this.message});
  const FormOutcome.success() : this();
  bool get ok => errors.isEmpty && message == null;
}
