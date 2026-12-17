// How an expense is divided between the people sharing it
enum SplitType {
  equal('EQUAL', 'Equal'),
  exact('EXACT', 'Amounts'),
  percent('PERCENT', 'Percent'),
  shares('SHARES', 'Shares');

  final String apiName; // what the backend calls it
  final String label; // the button on the form

  const SplitType(this.apiName, this.label);

  // One line shown under the buttons on the form
  String get explanation => switch (this) {
        SplitType.equal => 'Everyone pays the same share.',
        SplitType.exact =>
          'Type how much each person pays. It must add up to the total.',
        SplitType.percent =>
          'Type each person\'s percentage. They must add up to 100.',
        SplitType.shares =>
          'Type shares, such as 2, 1, 1: two shares pay double one.',
      };

  // The sentence shown on the details screen
  String get description => switch (this) {
        SplitType.equal => 'Split equally',
        SplitType.exact => 'Split by exact amounts',
        SplitType.percent => 'Split by percentage',
        SplitType.shares => 'Split by shares',
      };

  static SplitType fromApi(String? name) => SplitType.values.firstWhere(
        (type) => type.apiName == name,
        orElse: () => SplitType.equal,
      );
}
