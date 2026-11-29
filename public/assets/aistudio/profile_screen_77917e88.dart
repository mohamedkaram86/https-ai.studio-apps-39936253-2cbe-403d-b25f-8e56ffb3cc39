import 'package:flutter/material.dart';

class ProfileScreen extends StatelessWidget {
  const ProfileScreen({super.key});
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('حسابي')),
    body: ListView(padding: const EdgeInsets.all(20), children: const [
      CircleAvatar(radius: 42, child: Icon(Icons.person, size: 42)),
      SizedBox(height: 12),
      Center(child: Text('زائر ختمة', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold))),
      SizedBox(height: 24),
      ListTile(leading: Icon(Icons.person_outline), title: Text('البيانات الشخصية'), trailing: Icon(Icons.chevron_left)),
      ListTile(leading: Icon(Icons.notifications_outlined), title: Text('التنبيهات'), trailing: Icon(Icons.chevron_left)),
      ListTile(leading: Icon(Icons.download_outlined), title: Text('المحتوى دون إنترنت'), trailing: Icon(Icons.chevron_left)),
      ListTile(leading: Icon(Icons.privacy_tip_outlined), title: Text('الخصوصية والأمان'), trailing: Icon(Icons.chevron_left)),
      ListTile(leading: Icon(Icons.info_outline), title: Text('عن تطبيق ختمة'), trailing: Icon(Icons.chevron_left)),
    ]),
  );
}
