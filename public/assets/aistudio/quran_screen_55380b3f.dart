import 'package:flutter/material.dart';

class QuranScreen extends StatefulWidget {
  const QuranScreen({super.key});
  @override
  State<QuranScreen> createState() => _QuranScreenState();
}

class _QuranScreenState extends State<QuranScreen> {
  bool pageMode = false;
  int page = 1;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('المصحف الشريف'), actions: [
        IconButton(onPressed: () => setState(() => pageMode = !pageMode),
          icon: Icon(pageMode ? Icons.text_fields : Icons.auto_stories),
          tooltip: 'تغيير طريقة العرض'),
        IconButton(onPressed: () {}, icon: const Icon(Icons.bookmark_add_outlined)),
      ]),
      body: Column(children: [
        Padding(
          padding: const EdgeInsets.all(16),
          child: SegmentedButton<bool>(
            segments: const [
              ButtonSegment(value: false, label: Text('النص العثماني'), icon: Icon(Icons.text_fields)),
              ButtonSegment(value: true, label: Text('صفحات المصحف'), icon: Icon(Icons.auto_stories)),
            ],
            selected: {pageMode},
            onSelectionChanged: (v) => setState(() => pageMode = v.first),
          ),
        ),
        Expanded(
          child: Center(
            child: Container(
              margin: const EdgeInsets.all(20),
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: const Color(0xFFFFFCF4),
                border: Border.all(color: const Color(0xFFD9B96E)),
                borderRadius: BorderRadius.circular(16),
              ),
              child: pageMode
                ? Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                    const Icon(Icons.image_not_supported_outlined, size: 50, color: Colors.black38),
                    const SizedBox(height: 12),
                    const Text('لم تتم إضافة صور صفحات المصحف بعد', textAlign: TextAlign.center),
                    Text('صفحة $page'),
                  ])
                : const Column(mainAxisAlignment: MainAxisAlignment.center, children: [
                    Text('المصحف النصي', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
                    SizedBox(height: 16),
                    Text('سيظهر هنا النص العثماني المعتمد بعد إضافة حزمة القرآن المراجعة.',
                      textAlign: TextAlign.center, style: TextStyle(fontSize: 18, height: 2)),
                    SizedBox(height: 12),
                    Text('هذا موضع مخصص للمحتوى القرآني الموثق، وليس نصاً قرآنياً تجريبياً.'),
                  ]),
            ),
          ),
        ),
        Row(mainAxisAlignment: MainAxisAlignment.spaceEvenly, children: [
          IconButton(onPressed: page > 1 ? () => setState(() => page--) : null, icon: const Icon(Icons.chevron_right)),
          Text('صفحة $page'),
          IconButton(onPressed: page < 604 ? () => setState(() => page++) : null, icon: const Icon(Icons.chevron_left)),
        ]),
        const SizedBox(height: 12),
      ]),
    );
  }
}
