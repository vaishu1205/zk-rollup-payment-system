import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'screens/dashboard_screen.dart';
import 'screens/send_screen.dart';
import 'screens/history_screen.dart';
import 'screens/batches_screen.dart';

void main() {
  runApp(const ZKRollupApp());
}

final _router = GoRouter(
  routes: [
    ShellRoute(
      builder: (context, state, child) {
        return AppShell(child: child);
      },
      routes: [
        GoRoute(
          path: '/',
          builder: (context, state) => const DashboardScreen(),
        ),
        GoRoute(
          path: '/send',
          builder: (context, state) => const SendScreen(),
        ),
        GoRoute(
          path: '/history',
          builder: (context, state) => const HistoryScreen(),
        ),
        GoRoute(
          path: '/batches',
          builder: (context, state) => const BatchesScreen(),
        ),
      ],
    ),
  ],
);

class ZKRollupApp extends StatelessWidget {
  const ZKRollupApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      title: 'ZK Rollup Wallet',
      debugShowCheckedModeBanner: false,
      theme: ThemeData(
        colorScheme: ColorScheme.fromSeed(
          seedColor: const Color(0xFF6C63FF),
          brightness: Brightness.dark,
        ),
        useMaterial3: true,
        fontFamily: 'Roboto',
      ),
      routerConfig: _router,
    );
  }
}

class AppShell extends StatelessWidget {
  final Widget child;
  const AppShell({super.key, required this.child});

  @override
  Widget build(BuildContext context) {
    final location = GoRouterState.of(context).uri.toString();

    int currentIndex = 0;
    if (location == '/send') currentIndex = 1;
    if (location == '/history') currentIndex = 2;
    if (location == '/batches') currentIndex = 3;

    return Scaffold(
      backgroundColor: const Color(0xFF0F0F1A),
      body: child,
      bottomNavigationBar: Container(
        decoration: const BoxDecoration(
          color: Color(0xFF1A1A2E),
          border: Border(
            top: BorderSide(color: Color(0xFF2A2A4A), width: 1),
          ),
        ),
        child: NavigationBar(
          backgroundColor: const Color(0xFF1A1A2E),
          indicatorColor: const Color(0xFF6C63FF).withOpacity(0.3),
          selectedIndex: currentIndex,
          onDestinationSelected: (index) {
            switch (index) {
              case 0:
                context.go('/');
                break;
              case 1:
                context.go('/send');
                break;
              case 2:
                context.go('/history');
                break;
              case 3:
                context.go('/batches');
                break;
            }
          },
          destinations: const [
            NavigationDestination(
              icon: Icon(Icons.dashboard_outlined, color: Colors.white54),
              selectedIcon: Icon(Icons.dashboard, color: Color(0xFF6C63FF)),
              label: 'Dashboard',
            ),
            NavigationDestination(
              icon: Icon(Icons.send_outlined, color: Colors.white54),
              selectedIcon: Icon(Icons.send, color: Color(0xFF6C63FF)),
              label: 'Send',
            ),
            NavigationDestination(
              icon: Icon(Icons.history_outlined, color: Colors.white54),
              selectedIcon: Icon(Icons.history, color: Color(0xFF6C63FF)),
              label: 'History',
            ),
            NavigationDestination(
              icon: Icon(Icons.layers_outlined, color: Colors.white54),
              selectedIcon: Icon(Icons.layers, color: Color(0xFF6C63FF)),
              label: 'Batches',
            ),
          ],
        ),
      ),
    );
  }
}