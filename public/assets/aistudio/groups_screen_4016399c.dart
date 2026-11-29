import 'package:flutter/material.dart';
import '../../app.dart';
import 'create_group_screen.dart';

class GroupsScreen extends StatelessWidget {
  const GroupsScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('الختمات الجماعية')),
      floatingActionButton: FloatingActionButton.extended(
        backgroundColor: KhatmaApp.forest,
        foregroundColor: Colors.white,
        onPressed: () => Navigator.push(context, MaterialPageRoute(builder: (_) => const CreateGroupScreen())),
        icon: const Icon(Icons.add),
        label: const Text('إنشاء ختمة'),
      ),
      body: ListView(padding: const EdgeInsets.all(16), children: [
        const Text('اجتمعوا على قراءة القرآن الكريم', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
        const SizedBox(height: 8),
        const Text('أنشئ مجموعة للعائلة أو الأصدقاء ووزّع الأجزاء بسهولة.'),
        const SizedBox(height: 18),
        _groupCard('ختمة العائلة', 'أسبوعية • 8 أعضاء', 0.60),
        _groupCard('ختمة الأصدقاء', 'يومية • 12 عضواً', 0.35),
        const SizedBox(height: 70),
      ]),
    );
  }

  Widget _groupCard(String name, String details, double progress) => Card(
    child: Padding(padding: const EdgeInsets.all(16), child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
      Row(children: [
        const CircleAvatar(backgroundColor: Color(0xFFE4EFE8), child: Icon(Icons.groups, color: KhatmaApp.forest)),
        const SizedBox(width: 12),
        Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
          Text(name, style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16)),
          Text(details, style: const TextStyle(color: Colors.black54)),
        ])),
        const Icon(Icons.chevron_left),
      ]),
      const SizedBox(height: 14),
      LinearProgressIndicator(value: progress, color: KhatmaApp.forest, backgroundColor: const Color(0xFFE8E5DC)),
      const SizedBox(height: 6),
      Text('${(progress * 100).round()}% مكتمل', style: const TextStyle(color: Colors.black54)),
    ])),
  );
}
