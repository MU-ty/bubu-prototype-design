import 'package:flutter/foundation.dart';

import 'models/question.dart';

class PracticePushSignal {
  final String sessionId;
  final String title;
  final List<Question> questions;
  final String source;

  const PracticePushSignal({
    required this.sessionId,
    required this.title,
    required this.questions,
    required this.source,
  });
}

class WhiteboardSignalBridge extends ChangeNotifier {
  WhiteboardSignalBridge._();

  static final WhiteboardSignalBridge instance = WhiteboardSignalBridge._();

  PracticePushSignal? _pendingPractice;

  void receivePracticePush(PracticePushSignal signal) {
    _pendingPractice = signal;
    notifyListeners();
  }

  PracticePushSignal? consumePendingPractice() {
    final signal = _pendingPractice;
    _pendingPractice = null;
    return signal;
  }
}
