import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:web_socket_channel/web_socket_channel.dart';

import '../core/api/api_config.dart';
import '../core/api/api_mappers.dart';
import '../core/student_session.dart';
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

class PageChangedSignal {
  final String coursewareId;
  final int pageNo;

  const PageChangedSignal({
    required this.coursewareId,
    required this.pageNo,
  });
}

class WhiteboardSignalBridge extends ChangeNotifier {
  WhiteboardSignalBridge._();

  static final WhiteboardSignalBridge instance = WhiteboardSignalBridge._();

  PracticePushSignal? _pendingPractice;
  PageChangedSignal? _lastPageChanged;

  WebSocketChannel? _channel;
  StreamSubscription? _subscription;
  Timer? _heartbeat;
  String? _connectedSessionId;

  PageChangedSignal? get lastPageChanged => _lastPageChanged;
  bool get isConnected => _channel != null;

  void receivePracticePush(PracticePushSignal signal) {
    _pendingPractice = signal;
    notifyListeners();
  }

  PracticePushSignal? consumePendingPractice() {
    final signal = _pendingPractice;
    _pendingPractice = null;
    return signal;
  }

  /// 连接课堂 WebSocket，接收 `practice_push` / `page_changed`。
  Future<void> connectToSession(String sessionId) async {
    if (!ApiConfig.useApi) return;
    if (_connectedSessionId == sessionId && _channel != null) return;

    await disconnect();

    final token = StudentSession.instance.token ?? '';
    final clientId = 'student-${StudentSession.instance.user?['id'] ?? 'app'}';
    final uri = Uri.parse(
      '${ApiConfig.wsBase}/sessions/$sessionId?token=$token&clientId=$clientId',
    );

    try {
      _channel = WebSocketChannel.connect(uri);
      _connectedSessionId = sessionId;
      _subscription = _channel!.stream.listen(
        _onMessage,
        onError: (_) => disconnect(),
        onDone: () => disconnect(),
      );
      _heartbeat = Timer.periodic(const Duration(seconds: 25), (_) {
        _channel?.sink.add('ping');
      });
    } catch (_) {
      await disconnect();
    }
  }

  Future<void> disconnect() async {
    _heartbeat?.cancel();
    _heartbeat = null;
    await _subscription?.cancel();
    _subscription = null;
    await _channel?.sink.close();
    _channel = null;
    _connectedSessionId = null;
  }

  void _onMessage(dynamic raw) {
    Map<String, dynamic>? data;
    if (raw is String) {
      try {
        final decoded = jsonDecode(raw);
        if (decoded is Map) {
          data = Map<String, dynamic>.from(decoded);
        }
      } catch (_) {
        return;
      }
    } else if (raw is Map) {
      data = Map<String, dynamic>.from(raw);
    }
    if (data == null) return;

    switch (data['type']) {
      case 'practice_push':
        final practiceId = data['practiceSessionId']?.toString() ?? '';
        final questions = ApiMappers.questionsFromPracticePush(
          data['questions'] as List<dynamic>?,
        );
        receivePracticePush(
          PracticePushSignal(
            sessionId: practiceId,
            title: data['title']?.toString() ?? '随堂练习',
            questions: questions.isNotEmpty
                ? questions
                : const [],
            source: 'whiteboard',
          ),
        );
      case 'page_changed':
        final coursewareId = data['coursewareId']?.toString() ?? '';
        final pageNo = data['pageNo'] is int
            ? data['pageNo'] as int
            : int.tryParse('${data['pageNo']}') ?? 0;
        _lastPageChanged = PageChangedSignal(
          coursewareId: coursewareId,
          pageNo: pageNo,
        );
        notifyListeners();
      case 'pong':
        break;
    }
  }
}
