import 'package:flutter/material.dart';
import '../../services/group_repository.dart';

class CreateGroupScreen extends StatefulWidget {
  const CreateGroupScreen({super.key});
  @override
  State<CreateGroupScreen> createState() => _CreateGroupScreenState();
}

class _CreateGroupScreenState extends State<CreateGroupScreen> {
  final name = TextEditingController();
  String frequency = 'weekly';
  String privacy = 'private';
  bool busy = false;

  @override
  void dispose() { name.dispose(); super.dispose(); }

  Future<void> submit() async {
    if (name.text.trim().isEmpty) return;
    setState(() => busy = true);
    try {
      final id = await GroupRepository().createGroup(
        name: name.text,
        frequency: frequency,
        privacy: privacy,
      );
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('تم إنشاء المجموعة: $id')));
      Navigator.pop(context);
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('تعذر إنشاء المجموعة: $e')));
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('إنشاء مجموعة جديدة')),
      body: ListView(padding: const EdgeInsets.all(20), children: [
        TextField(controller: name, decoration: const InputDecoration(labelText: 'اسم المجموعة', border: OutlineInputBorder())),
        const SizedBox(height: 18),
        const Text('نوع الختمة', style: TextStyle(fontWeight: FontWeight.bold)),
        const SizedBox(height: 8),
        DropdownButtonFormField<String>(
          value: frequency,
          items: const [
            DropdownMenuItem(value: 'daily', child: Text('يومية')),
            DropdownMenuItem(value: 'weekly', child: Text('أسبوعية')),
            DropdownMenuItem(value: 'monthly', child: Text('شهرية')),
            DropdownMenuItem(value: 'custom', child: Text('مدة مخصصة')),
          ],
          onChanged: (v) => setState(() => frequency = v ?? 'weekly'),
        ),
        const SizedBox(height: 18),
        const Text('خصوصية المجموعة', style: TextStyle(fontWeight: FontWeight.bold)),
        const SizedBox(height: 8),
        DropdownButtonFormField<String>(
          value: privacy,
          items: const [
            DropdownMenuItem(value: 'private', child: Text('خاصة برابط دعوة')),
            DropdownMenuItem(value: 'public', child: Text('عامة')),
          ],
          onChanged: (v) => setState(() => privacy = v ?? 'private'),
        ),
        const SizedBox(height: 26),
        FilledButton(onPressed: busy ? null : submit, child: Text(busy ? 'جارٍ الإنشاء...' : 'إنشاء المجموعة')),
      ]),
    );
  }
}
