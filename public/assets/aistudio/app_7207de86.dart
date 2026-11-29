import 'package:flutter/material.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'features/shell/home_shell.dart';

class KhatmaApp extends StatelessWidget {
  const KhatmaApp({super.key});

  static const forest = Color(0xFF123D30);
  static const gold = Color(0xFFD9B96E);

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'ختمة | KHATMA',
      debugShowCheckedModeBanner: false,
      locale: const Locale('ar'),
      supportedLocales: const [Locale('ar'), Locale('en')],
      localizationsDelegates: const [
        GlobalMaterialLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
      ],
      theme: ThemeData(
        useMaterial3: true,
        colorScheme: ColorScheme.fromSeed(
          seedColor: forest,
          primary: forest,
          secondary: gold,
          surface: const Color(0xFFFFFCF4),
        ),
        scaffoldBackgroundColor: const Color(0xFFF8F7F1),
        fontFamily: 'Arial',
        appBarTheme: const AppBarTheme(
          backgroundColor: forest,
          foregroundColor: Colors.white,
          centerTitle: false,
        ),
        cardTheme: CardTheme(
          color: Colors.white,
          elevation: 0,
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(18),
            side: const BorderSide(color: Color(0xFFEAE7DE)),
          ),
        ),
      ),
      home: const HomeShell(),
    );
  }
}
