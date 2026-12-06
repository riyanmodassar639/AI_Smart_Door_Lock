import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'hud_modals.dart';

void main() {
  runApp(const SmartDoorApp());
}

enum AuthView { welcome, signin, signup, forgot, authenticated }
enum PanelRole { owner, member }
enum LockState { locked, unlocked }

class DoorDevice {
  final String id;
  final String name;
  final String hardwareId;
  final String controller;
  final String lockType;
  String bleStatus;
  int rssi;
  final String reedSensor;
  final int battery;
  int totalVerified;

  DoorDevice({
    required this.id,
    required this.name,
    required this.hardwareId,
    required this.controller,
    required this.lockType,
    required this.bleStatus,
    required this.rssi,
    required this.reedSensor,
    required this.battery,
    required this.totalVerified,
  });
}

class HouseholdMember {
  final String id;
  final String memberCode;
  final String name;
  final String email;
  final String role;
  bool enrolled;
  final String schedule;

  HouseholdMember({
    required this.id,
    required this.memberCode,
    required this.name,
    required this.email,
    required this.role,
    required this.enrolled,
    required this.schedule,
  });
}

class AccessEvent {
  final String member;
  final String role;
  final String device;
  final String method;
  final bool granted;
  final String? reason;
  final String time;

  AccessEvent({
    required this.member,
    required this.role,
    required this.device,
    required this.method,
    required this.granted,
    this.reason,
    required this.time,
  });
}

class SmartDoorApp extends StatefulWidget {
  const SmartDoorApp({super.key});

  @override
  State<SmartDoorApp> createState() => _SmartDoorAppState();
}

class _SmartDoorAppState extends State<SmartDoorApp> {
  bool darkMode = true;
  bool reduceMotion = false;
  AuthView authView = AuthView.welcome;
  PanelRole panelRole = PanelRole.owner;
  PanelRole loginMode = PanelRole.owner;
  int navIndex = 0;

  String householdName = 'Khan Household';
  String houseAddress = 'Sector F-7, Islamabad';

  LockState lockState = LockState.locked;
  int relockSeconds = 0;
  Timer? relockTimer;

  final List<DoorDevice> doors = [
    DoorDevice(
      id: 'door-1',
      name: 'Front Door',
      hardwareId: 'ESP32-S3-8A4F',
      controller: 'ESP32-S3',
      lockType: '12V Fail-Secure Solenoid',
      bleStatus: 'Connected',
      rssi: -54,
      reedSensor: 'Closed',
      battery: 94,
      totalVerified: 142,
    ),
    DoorDevice(
      id: 'door-2',
      name: 'Garage Entry',
      hardwareId: 'ESP32-C3-2B91',
      controller: 'ESP32-C3',
      lockType: '12V Electric Strike',
      bleStatus: 'Paired',
      rssi: -68,
      reedSensor: 'Closed',
      battery: 88,
      totalVerified: 64,
    ),
  ];

  final List<HouseholdMember> members = [
    HouseholdMember(
      id: 'mem-1',
      memberCode: 'MEM-1001',
      name: 'Father',
      email: 'owner@khanhousehold.pk',
      role: 'Owner',
      enrolled: true,
      schedule: '24/7 Unlimited',
    ),
    HouseholdMember(
      id: 'mem-2',
      memberCode: 'MEM-1002',
      name: 'Mother',
      email: 'mother@khanhousehold.pk',
      role: 'Admin',
      enrolled: true,
      schedule: '24/7 Unlimited',
    ),
    HouseholdMember(
      id: 'mem-3',
      memberCode: 'MEM-1003',
      name: 'Son',
      email: 'son@khanhousehold.pk',
      role: 'Member',
      enrolled: true,
      schedule: '06:00 AM – 11:00 PM',
    ),
  ];

  final List<AccessEvent> history = [
    AccessEvent(
      member: 'Father',
      role: 'Owner',
      device: 'Front Door',
      method: 'Face + Liveness + BLE',
      granted: true,
      time: '2 mins ago',
    ),
    AccessEvent(
      member: 'Son',
      role: 'Member',
      device: 'Front Door',
      method: 'Selected: Father',
      granted: false,
      reason: '1:1 Profile Mismatch',
      time: '18 mins ago',
    ),
  ];

  late String selectedDoorId = doors.first.id;
  late String selectedMemberId = members.first.id;
  late HouseholdMember loggedInMember = members.first;

  final _ownerEmailCtrl = TextEditingController(text: 'owner@khanhousehold.pk');
  final _ownerPassCtrl = TextEditingController(text: '••••••••');
  final _memberNameCtrl = TextEditingController(text: 'Mother');
  final _memberEmailCtrl = TextEditingController(text: 'mother@khanhousehold.pk');
  final _memberCodeCtrl = TextEditingController(text: 'MEM-1002');
  String loginError = '';

  DoorDevice get selectedDoor => doors.firstWhere((d) => d.id == selectedDoorId, orElse: () => doors.first);
  HouseholdMember get selectedMember => panelRole == PanelRole.member
      ? loggedInMember
      : members.firstWhere((m) => m.id == selectedMemberId, orElse: () => members.first);

  @override
  void dispose() {
    relockTimer?.cancel();
    super.dispose();
  }

  void _triggerUnlock() {
    setState(() {
      lockState = LockState.unlocked;
      relockSeconds = 5;
      selectedDoor.totalVerified += 1;
      history.insert(
        0,
        AccessEvent(
          member: selectedMember.name,
          role: selectedMember.role,
          device: selectedDoor.name,
          method: 'Face + Liveness + BLE',
          granted: true,
          time: 'Just now',
        ),
      );
    });
    relockTimer?.cancel();
    relockTimer = Timer.periodic(const Duration(seconds: 1), (t) {
      if (relockSeconds <= 1) {
        t.cancel();
        setState(() {
          lockState = LockState.locked;
          relockSeconds = 0;
        });
      } else {
        setState(() => relockSeconds -= 1);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final theme = ThemeData(
      brightness: darkMode ? Brightness.dark : Brightness.light,
      scaffoldBackgroundColor: darkMode ? const Color(0xFF030712) : const Color(0xFFF1F5F9),
      colorScheme: ColorScheme.fromSeed(
        seedColor: const Color(0xFF06B6D4),
        brightness: darkMode ? Brightness.dark : Brightness.light,
      ),
      useMaterial3: true,
    );

    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'AI Smart Door (Flutter)',
      theme: theme,
      home: authView != AuthView.authenticated ? _buildAuthScaffold() : _buildMainApp(),
    );
  }

  Widget _buildAuthScaffold() {
    final surface = darkMode ? const Color(0xFF0B1220) : Colors.white;
    final border = darkMode ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0);

    return Scaffold(
      appBar: AppBar(
        backgroundColor: Colors.transparent,
        elevation: 0,
        title: const Row(
          children: [
            Icon(Icons.shield_outlined, color: Color(0xFF06B6D4)),
            SizedBox(width: 8),
            Text('AI Smart Door', style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
          ],
        ),
        actions: [
          IconButton(
            onPressed: () => setState(() => darkMode = !darkMode),
            icon: Icon(darkMode ? Icons.wb_sunny_outlined : Icons.dark_mode_outlined),
          ),
        ],
      ),
      body: Center(
        child: SingleChildScrollView(
          padding: const EdgeInsets.all(20),
          child: ConstrainedBox(
            constraints: const BoxConstraints(maxWidth: 440),
            child: Container(
              padding: const EdgeInsets.all(24),
              decoration: BoxDecoration(
                color: surface,
                borderRadius: BorderRadius.circular(24),
                border: Border.all(color: border),
              ),
              child: authView == AuthView.welcome
                  ? _buildWelcomeCard()
                  : authView == AuthView.signin
                      ? _buildSignInCard()
                      : _buildSignUpCard(),
            ),
          ),
        ),
      ),
    );
  }

  Widget _buildWelcomeCard() {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        const Icon(Icons.face_retouching_natural, size: 56, color: Color(0xFF06B6D4)),
        const SizedBox(height: 16),
        const Text(
          'Face-Verified, BLE-Controlled Access',
          textAlign: TextAlign.center,
          style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold),
        ),
        const SizedBox(height: 8),
        const Text(
          'Separate Owner & Member panels with on-device 1:1 face verification, liveness detection, and signed ESP32 BLE unlock.',
          textAlign: TextAlign.center,
          style: TextStyle(fontSize: 13, color: Colors.grey),
        ),
        const SizedBox(height: 24),
        SizedBox(
          width: double.infinity,
          child: FilledButton(
            onPressed: () => setState(() => authView = AuthView.signin),
            style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16)),
            child: const Text('Sign In (Owner / Member)'),
          ),
        ),
        const SizedBox(height: 12),
        SizedBox(
          width: double.infinity,
          child: OutlinedButton(
            onPressed: () => setState(() => authView = AuthView.signup),
            style: OutlinedButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16)),
            child: const Text('Create Household Account (Owner Sign Up)'),
          ),
        ),
      ],
    );
  }

  Widget _buildSignInCard() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        Align(
          alignment: Alignment.centerLeft,
          child: TextButton(
            onPressed: () => setState(() => authView = AuthView.welcome),
            child: const Text('← Back to Welcome'),
          ),
        ),
        const Text('Sign In', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
        const SizedBox(height: 12),
        SegmentedButton<PanelRole>(
          segments: const [
            ButtonSegment(value: PanelRole.owner, label: Text('Owner Panel')),
            ButtonSegment(value: PanelRole.member, label: Text('Member Panel')),
          ],
          selected: {loginMode},
          onSelectionChanged: (s) => setState(() {
            loginMode = s.first;
            loginError = '';
          }),
        ),
        const SizedBox(height: 16),
        if (loginMode == PanelRole.owner) ...[
          TextField(controller: _ownerEmailCtrl, decoration: const InputDecoration(labelText: 'Owner Email', border: OutlineInputBorder())),
          const SizedBox(height: 12),
          TextField(controller: _ownerPassCtrl, obscureText: true, decoration: const InputDecoration(labelText: 'Password', border: OutlineInputBorder())),
          const SizedBox(height: 16),
          FilledButton(
            onPressed: () => setState(() {
              panelRole = PanelRole.owner;
              loggedInMember = members.first;
              authView = AuthView.authenticated;
            }),
            style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16)),
            child: const Text('Sign In to Owner Panel'),
          ),
        ] else ...[
          TextField(controller: _memberNameCtrl, decoration: const InputDecoration(labelText: 'Full Name', border: OutlineInputBorder())),
          const SizedBox(height: 12),
          TextField(controller: _memberEmailCtrl, decoration: const InputDecoration(labelText: 'Member Email', border: OutlineInputBorder())),
          const SizedBox(height: 12),
          TextField(controller: _memberCodeCtrl, decoration: const InputDecoration(labelText: 'Unique Member ID (e.g. MEM-1002)', border: OutlineInputBorder())),
          if (loginError.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(loginError, style: const TextStyle(color: Colors.redAccent, fontSize: 12)),
          ],
          const SizedBox(height: 16),
          FilledButton(
            onPressed: () {
              final idx = members.indexWhere(
                (m) =>
                    m.memberCode.toLowerCase() == _memberCodeCtrl.text.trim().toLowerCase() &&
                    m.email.toLowerCase() == _memberEmailCtrl.text.trim().toLowerCase(),
              );
              if (idx == -1) {
                setState(() => loginError = 'Invalid Member ID or Email. Ask Household Owner.');
                return;
              }
              setState(() {
                loginError = '';
                panelRole = PanelRole.member;
                loggedInMember = members[idx];
                selectedMemberId = members[idx].id;
                navIndex = 0;
                authView = AuthView.authenticated;
              });
            },
            style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16)),
            child: const Text('Sign In to Member Panel'),
          ),
        ],
      ],
    );
  }

  Widget _buildSignUpCard() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      mainAxisSize: MainAxisSize.min,
      children: [
        Align(
          alignment: Alignment.centerLeft,
          child: TextButton(
            onPressed: () => setState(() => authView = AuthView.welcome),
            child: const Text('← Back to Welcome'),
          ),
        ),
        const Text('Owner Sign Up', style: TextStyle(fontSize: 22, fontWeight: FontWeight.bold)),
        const SizedBox(height: 12),
        TextField(
          onChanged: (v) => householdName = v,
          decoration: const InputDecoration(labelText: 'Household Name', border: OutlineInputBorder()),
        ),
        const SizedBox(height: 12),
        TextField(
          onChanged: (v) => houseAddress = v,
          decoration: const InputDecoration(labelText: 'House Address / City', border: OutlineInputBorder()),
        ),
        const SizedBox(height: 12),
        TextField(controller: _ownerEmailCtrl, decoration: const InputDecoration(labelText: 'Owner Email', border: OutlineInputBorder())),
        const SizedBox(height: 12),
        TextField(controller: _ownerPassCtrl, obscureText: true, decoration: const InputDecoration(labelText: 'Password', border: OutlineInputBorder())),
        const SizedBox(height: 16),
        FilledButton(
          onPressed: () => setState(() {
            panelRole = PanelRole.owner;
            authView = AuthView.authenticated;
          }),
          style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16)),
          child: const Text('Create Household & Open Owner Panel'),
        ),
      ],
    );
  }

  Widget _buildMainApp() {
    final destinations = panelRole == PanelRole.owner
        ? const [
            NavigationDestination(icon: Icon(Icons.dashboard_outlined), label: 'Dashboard'),
            NavigationDestination(icon: Icon(Icons.door_front_door_outlined), label: 'Doors'),
            NavigationDestination(icon: Icon(Icons.people_outline), label: 'Members'),
            NavigationDestination(icon: Icon(Icons.history), label: 'History'),
            NavigationDestination(icon: Icon(Icons.settings_outlined), label: 'Settings'),
          ]
        : const [
            NavigationDestination(icon: Icon(Icons.dashboard_outlined), label: 'My Unlock'),
            NavigationDestination(icon: Icon(Icons.door_front_door_outlined), label: 'My Doors'),
            NavigationDestination(icon: Icon(Icons.history), label: 'History'),
            NavigationDestination(icon: Icon(Icons.settings_outlined), label: 'Settings'),
          ];

    return Scaffold(
      appBar: AppBar(
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(selectedDoor.name, style: const TextStyle(fontSize: 16, fontWeight: FontWeight.bold)),
            Text('$householdName • ${panelRole == PanelRole.owner ? "Owner Panel" : loggedInMember.memberCode}',
                style: const TextStyle(fontSize: 11, color: Colors.grey)),
          ],
        ),
        actions: [
          IconButton(
            onPressed: () => setState(() => darkMode = !darkMode),
            icon: Icon(darkMode ? Icons.wb_sunny_outlined : Icons.dark_mode_outlined),
          ),
        ],
      ),
      body: _buildTabBody(),
      bottomNavigationBar: NavigationBar(
        selectedIndex: navIndex,
        onDestinationSelected: (i) => setState(() => navIndex = i),
        destinations: destinations,
      ),
    );
  }

  Widget _buildTabBody() {
    if (navIndex == 0) return _buildDashboardTab();
    if (navIndex == 1) return _buildDoorsTab();
    if (panelRole == PanelRole.owner && navIndex == 2) return _buildMembersTab();
    if ((panelRole == PanelRole.owner && navIndex == 3) || (panelRole == PanelRole.member && navIndex == 2)) {
      return _buildHistoryTab();
    }
    return _buildSettingsTab();
  }

  Widget _buildDashboardTab() {
    final isUnlocked = lockState == LockState.unlocked;
    final surface = darkMode ? const Color(0xFF0B1220) : Colors.white;
    final border = darkMode ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0);

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(color: surface, borderRadius: BorderRadius.circular(24), border: Border.all(color: border)),
          child: Column(
            children: [
              Icon(isUnlocked ? Icons.lock_open : Icons.lock_outline, size: 52, color: isUnlocked ? Colors.green : const Color(0xFF06B6D4)),
              const SizedBox(height: 8),
              Text(isUnlocked ? 'UNLOCKED (Relock in ${relockSeconds}s)' : 'LOCKED • FAIL-SECURE',
                  style: TextStyle(fontSize: 16, fontWeight: FontWeight.bold, color: isUnlocked ? Colors.green : const Color(0xFF06B6D4))),
              const SizedBox(height: 16),
              DropdownButtonFormField<String>(
                value: selectedDoorId,
                decoration: const InputDecoration(labelText: 'Target Door', border: OutlineInputBorder()),
                items: doors.map((d) => DropdownMenuItem(value: d.id, child: Text('${d.name} (${d.controller})'))).toList(),
                onChanged: (v) => setState(() => selectedDoorId = v!),
              ),
              const SizedBox(height: 12),
              if (panelRole == PanelRole.owner)
                DropdownButtonFormField<String>(
                  value: selectedMemberId,
                  decoration: const InputDecoration(labelText: 'Member Profile (1:1)', border: OutlineInputBorder()),
                  items: members.map((m) => DropdownMenuItem(value: m.id, child: Text('${m.name} (${m.role})'))).toList(),
                  onChanged: (v) => setState(() => selectedMemberId = v!),
                ),
              const SizedBox(height: 16),
              SizedBox(
                width: double.infinity,
                child: Builder(
                  builder: (ctx) => FilledButton.icon(
                    onPressed: () {
                      showDialog(
                        context: ctx,
                        builder: (_) => FuturisticFaceUnlockModal(
                          memberName: selectedMember.name,
                          doorName: selectedDoor.name,
                          onGranted: _triggerUnlock,
                          onDenied: () {
                            setState(() {
                              history.insert(
                                0,
                                AccessEvent(
                                  member: selectedMember.name,
                                  role: selectedMember.role,
                                  device: selectedDoor.name,
                                  method: '1:1 Face Verification',
                                  granted: false,
                                  reason: 'Liveness / Profile Mismatch',
                                  time: 'Just now',
                                ),
                              );
                            });
                          },
                        ),
                      );
                    },
                    icon: const Icon(Icons.face),
                    label: Text(isUnlocked ? 'Unlocked' : 'Scan Face & Unlock ${selectedDoor.name}'),
                    style: FilledButton.styleFrom(padding: const EdgeInsets.symmetric(vertical: 16)),
                  ),
                ),
              ),
            ],
          ),
        ),
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(child: _statCard('Battery', '${selectedDoor.battery}%', Icons.battery_charging_full)),
            const SizedBox(width: 12),
            Expanded(child: _statCard('Total Verified', '${selectedDoor.totalVerified}', Icons.verified_user_outlined)),
          ],
        ),
      ],
    );
  }

  Widget _statCard(String title, String value, IconData icon) {
    final surface = darkMode ? const Color(0xFF0B1220) : Colors.white;
    final border = darkMode ? const Color(0xFF1E293B) : const Color(0xFFE2E8F0);
    return Container(
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(color: surface, borderRadius: BorderRadius.circular(20), border: Border.all(color: border)),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: const Color(0xFF06B6D4)),
          const SizedBox(height: 8),
          Text(value, style: const TextStyle(fontSize: 20, fontWeight: FontWeight.bold)),
          Text(title, style: const TextStyle(fontSize: 12, color: Colors.grey)),
        ],
      ),
    );
  }

  Widget _buildDoorsTab() {
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: doors.length,
      itemBuilder: (ctx, i) {
        final d = doors[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          child: ListTile(
            leading: const Icon(Icons.door_front_door_outlined, color: Color(0xFF06B6D4)),
            title: Text(d.name, style: const TextStyle(fontWeight: FontWeight.bold)),
            subtitle: Text('${d.controller} • ${d.hardwareId}\nBattery: ${d.battery}% • Verified: ${d.totalVerified}'),
            isThreeLine: true,
            trailing: Chip(label: Text(d.bleStatus)),
            onTap: () => setState(() => selectedDoorId = d.id),
          ),
        );
      },
    );
  }

  Widget _buildMembersTab() {
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: members.length,
      itemBuilder: (ctx, i) {
        final m = members[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 12),
          child: ListTile(
            leading: CircleAvatar(child: Text(m.name.substring(0, 2).toUpperCase())),
            title: Text('${m.name} (${m.role})', style: const TextStyle(fontWeight: FontWeight.bold)),
            subtitle: Text('${m.email}\nID: ${m.memberCode} • ${m.schedule}'),
            isThreeLine: true,
            trailing: Row(
              mainAxisSize: MainAxisSize.min,
              children: [
                Builder(
                  builder: (ctx) => TextButton(
                    onPressed: () {
                      showDialog(
                        context: ctx,
                        builder: (_) => FuturisticFaceEnrollModal(
                          memberName: m.name,
                          onEnrolled: () => setState(() => m.enrolled = true),
                        ),
                      );
                    },
                    child: Text(m.enrolled ? 'Re-enroll' : 'Enroll Face'),
                  ),
                ),
                IconButton(
                  icon: const Icon(Icons.copy),
                  onPressed: () => Clipboard.setData(ClipboardData(text: m.memberCode)),
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildHistoryTab() {
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: history.length,
      itemBuilder: (ctx, i) {
        final e = history[i];
        return Card(
          margin: const EdgeInsets.only(bottom: 10),
          child: ListTile(
            leading: Icon(e.granted ? Icons.check_circle : Icons.cancel, color: e.granted ? Colors.green : Colors.redAccent),
            title: Text('${e.member} • ${e.device}'),
            subtitle: Text('${e.method}${e.reason != null ? " • ${e.reason}" : ""}'),
            trailing: Text(e.time, style: const TextStyle(fontSize: 11, color: Colors.grey)),
          ),
        );
      },
    );
  }

  Widget _buildSettingsTab() {
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        SwitchListTile(
          title: const Text('Dark Mode'),
          value: darkMode,
          onChanged: (v) => setState(() => darkMode = v),
        ),
        SwitchListTile(
          title: const Text('Reduce Motion'),
          value: reduceMotion,
          onChanged: (v) => setState(() => reduceMotion = v),
        ),
        const SizedBox(height: 16),
        FilledButton.icon(
          onPressed: () => setState(() {
            navIndex = 0;
            authView = AuthView.welcome;
          }),
          icon: const Icon(Icons.logout),
          label: const Text('Log Out'),
        ),
      ],
    );
  }
}
