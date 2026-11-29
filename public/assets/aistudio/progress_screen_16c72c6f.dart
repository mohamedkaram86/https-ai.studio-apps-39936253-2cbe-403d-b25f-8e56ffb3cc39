import 'package:flutter/material.dart';

class ProgressScreen extends StatelessWidget {
  const ProgressScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('إنجازاتي')),
    body: ListView(padding: const EdgeInsets.all(20), children: [
      const Text('رحلتك مع القرآن', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
      const SizedBox(height: 18),
      Row(children: [
        _stat('0', 'ختمات مكتملة'),
        _stat('0', 'أجزاء مقروءة'),
        _stat('0', 'صفحات مقروءة'),
      ]),
      const SizedBox(height: 20),
      const Card(child: Padding(padding: EdgeInsets.all(18), child: Text('ستظهر إحصائياتك هنا بعد تسجيل القراءة وإتمام الأجزاء.'))),
    ]),
  );

  Widget _stat(String value, String label) => Expanded(child: Card(child: Padding(
    padding: const EdgeInsets.symmetric(vertical: 20, horizontal: 6),
    child: Column(children: [
      Text(value, style: const TextStyle(fontSize: 24, fontWeight: FontWeight.bold, color: Color(0xFF123D30))),
      Text(label, textAlign: TextAlign.center, style: const TextStyle(fontSize: 11)),
    ]),
  )));
}
