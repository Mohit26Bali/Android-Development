/// Where a swipe on a job card sends it: right = start/resume work, left = resolve (or hold). Null means that direction is not allowed.
class SwipeMoves {
  final String? right, left;
  const SwipeMoves(this.right, this.left);
  bool get none => right == null && left == null;
}
