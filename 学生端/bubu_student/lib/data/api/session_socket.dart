import 'dart:async';
import 'dart:convert';

import 'package:web_socket_channel/web_socket_channel.dart';

import 'api_client.dart';

/// 课堂会话 WebSocket：连接 /ws/v1/sessions/{sessionId}，解码 JSON 消息流，
/// 自带 20s 心跳与断线重连。上层订阅 [messages] 处理 practice_push 等事件。
class SessionSocket {
  SessionSocket(this.sessionId, {this.token});

  final String sessionId;
  final String? token;

  WebSocketChannel? _channel;
  final StreamController<Map<String, dynamic>> _controller =
      StreamController<Map<String, dynamic>>.broadcast();
  Timer? _ping;
  bool _closed = false;

  Stream<Map<String, dynamic>> get messages => _controller.stream;

  void connect() {
    _closed = false;
    final uri = Uri.parse('${ApiConfig.wsBase}/ws/v1/sessions/$sessionId').replace(
      queryParameters: {
        if (token != null && token!.isNotEmpty) 'token': token!,
        'clientId': 'student',
      },
    );
    try {
      _channel = WebSocketChannel.connect(uri);
    } catch (_) {
      _scheduleReconnect();
      return;
    }
    _channel!.stream.listen(
      (event) {
        try {
          final decoded = jsonDecode(event as String);
          if (decoded is Map<String, dynamic>) {
            _controller.add(decoded);
          } else if (decoded is Map) {
            _controller.add(decoded.cast<String, dynamic>());
          }
        } catch (_) {
          // ignore non-JSON frames (e.g. pong)
        }
      },
      onDone: _scheduleReconnect,
      onError: (_) => _scheduleReconnect(),
      cancelOnError: true,
    );
    _ping?.cancel();
    _ping = Timer.periodic(const Duration(seconds: 20), (_) {
      try {
        _channel?.sink.add('ping');
      } catch (_) {}
    });
  }

  void _scheduleReconnect() {
    _ping?.cancel();
    if (_closed) return;
    Future.delayed(const Duration(seconds: 3), () {
      if (!_closed) connect();
    });
  }

  void dispose() {
    _closed = true;
    _ping?.cancel();
    try {
      _channel?.sink.close();
    } catch (_) {}
    _controller.close();
  }
}
