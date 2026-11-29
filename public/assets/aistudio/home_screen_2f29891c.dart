import 'package:flutter/material.dart';
import '../../app.dart';

class HomeScreen extends StatelessWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return ListView(
      padding: const EdgeInsets.all(20),
      children: [
        Row(children: [
          const CircleAvatar(backgroundColor: KhatmaApp.forest, child: Icon(Icons.menu_book, color: Colors.white)),
          const SizedBox(width: 12),
          const Expanded(child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('السلام عليكم', style: TextStyle(color: Colors.black54)),
            Text('مرحباً بك في ختمة', style: TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
          ])),
          IconButton(onPressed: () {}, icon: const Icon(Icons.notifications_none)),
        ]),
        const SizedBox(height: 22),
        Container(
          padding: const EdgeInsets.all(22),
          decoration: BoxDecoration(
            color: KhatmaApp.forest,
            borderRadius: BorderRadius.circular(24),
          ),
          child: const Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            Text('آية اليوم', style: TextStyle(color: KhatmaApp.gold, fontWeight: FontWeight.bold)),
            SizedBox(height: 16),
            Text('﴿ وَهُوَ مَعَكُمْ أَيْنَ مَا كُنْتُمْ ﴾',
              textAlign: TextAlign.center,
              style: TextStyle(color: Colors.white, fontSize: 25, height: 1.8)),
            SizedBox(height: 8),
            Text('سورة الحديد – 4', style: TextStyle(color: Colors.white70)),
          ]),
        ),
        const SizedBox(height: 18),
        Card(child: Padding(
          padding: const EdgeInsets.all(18),
          child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
            const Text('تابع قراءتك', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 18)),
            const SizedBox(height: 8),
            const Text('ابدأ من آخر موضع حفظته في المصحف.'),
            const SizedBox(height: 12),
            FilledButton.icon(onPressed: () {}, icon: const Icon(Icons.menu_book), label: const Text('متابعة القراءة')),
          ]),
        )),
        const SizedBox(height: 12),
        const Text('مساحتك القرآنية', style: TextStyle(fontSize: 18, fontWeight: FontWeight.bold)),
        const SizedBox(height: 10),
        Row(children: [
          _quickCard(Icons.groups, 'ختمة جماعية', 'شارك أصدقاءك'),
          const SizedBox(width: 10),
          _quickCard(Icons.bookmark, 'علاماتي', 'مواضع محفوظة'),
        ]),
      ],
    );
  }

  Widget _quickCard(IconData icon, String title, String subtitle) => Expanded(
    child: Card(child: Padding(
      padding: const EdgeInsets.all(14),
      child: Column(crossAxisAlignment: CrossAxisAlignment.start, children: [
        Icon(icon, color: KhatmaApp.forest, size: 28),
        const SizedBox(height: 8),
        Text(title, style: const TextStyle(fontWeight: FontWeight.bold)),
        Text(subtitle, style: const TextStyle(color: Colors.black54, fontSize: 12)),
      ]),
    )),
  );
}
