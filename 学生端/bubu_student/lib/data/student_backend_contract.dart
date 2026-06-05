enum StudentBackendEndpoint {
  classroomSession,
  practiceReceive,
  practiceSubmit,
  lectureFeedback,
  wrongBookSync,
  homeworkList,
  homeworkSubmit,
  mediaUpload,
}

extension StudentBackendEndpointX on StudentBackendEndpoint {
  String get method {
    switch (this) {
      case StudentBackendEndpoint.classroomSession:
      case StudentBackendEndpoint.homeworkList:
        return 'GET';
      case StudentBackendEndpoint.practiceReceive:
      case StudentBackendEndpoint.practiceSubmit:
      case StudentBackendEndpoint.lectureFeedback:
      case StudentBackendEndpoint.wrongBookSync:
      case StudentBackendEndpoint.homeworkSubmit:
      case StudentBackendEndpoint.mediaUpload:
        return 'POST';
    }
  }

  String get path {
    switch (this) {
      case StudentBackendEndpoint.classroomSession:
        return '/api/student/classroom/session';
      case StudentBackendEndpoint.practiceReceive:
        return '/api/student/classroom/practice/receive';
      case StudentBackendEndpoint.practiceSubmit:
        return '/api/student/classroom/practice/submit';
      case StudentBackendEndpoint.lectureFeedback:
        return '/api/student/classroom/lecture/feedback';
      case StudentBackendEndpoint.wrongBookSync:
        return '/api/student/wrong-book/sync';
      case StudentBackendEndpoint.homeworkList:
        return '/api/student/homework';
      case StudentBackendEndpoint.homeworkSubmit:
        return '/api/student/homework/submit';
      case StudentBackendEndpoint.mediaUpload:
        return '/api/student/media/upload';
    }
  }
}

class StudentBackendContract {
  StudentBackendContract._();

  static const note = '占位接口契约：当前学生端演示使用 Mock 数据；后端接入时保持页面调用语义不变。';

  static void logPlaceholderCall(StudentBackendEndpoint endpoint) {
    assert(() {
      // ignore: avoid_print
      print('[StudentBackendContract] ${endpoint.method} ${endpoint.path}');
      return true;
    }());
  }
}
