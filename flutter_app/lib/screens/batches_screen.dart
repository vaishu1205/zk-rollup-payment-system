import 'package:flutter/material.dart';
import '../services/api_service.dart';

class BatchesScreen extends StatefulWidget {
  const BatchesScreen({super.key});

  @override
  State<BatchesScreen> createState() => _BatchesScreenState();
}

class _BatchesScreenState extends State<BatchesScreen> {
  final ApiService _api = ApiService();
  List<dynamic> _batches = [];
  Map<String, dynamic>? _selectedBatchDetail;
  bool _loading = false;
  bool _detailLoading = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _fetchBatches();
  }

  Future<void> _fetchBatches() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final batches = await _api.getBatches();
      setState(() {
        _batches = batches;
        _loading = false;
      });
    } catch (e) {
      setState(() {
        _error = e.toString();
        _loading = false;
      });
    }
  }

  Future<void> _fetchBatchDetail(int batchIndex) async {
    setState(() {
      _detailLoading = true;
      _selectedBatchDetail = null;
    });
    try {
      final detail = await _api.getBatchDetail(batchIndex);
      setState(() {
        _selectedBatchDetail = detail;
        _detailLoading = false;
      });
    } catch (e) {
      setState(() {
        _detailLoading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: const Color(0xFF0F0F1A),
      appBar: AppBar(
        backgroundColor: const Color(0xFF1A1A2E),
        title: const Text(
          'Batch Explorer',
          style: TextStyle(color: Colors.white, fontWeight: FontWeight.bold),
        ),
        iconTheme: const IconThemeData(color: Colors.white),
        elevation: 0,
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh, color: Color(0xFF6C63FF)),
            onPressed: _fetchBatches,
          ),
        ],
      ),
      body: _loading
          ? const Center(
              child: CircularProgressIndicator(color: Color(0xFF6C63FF)))
          : _error != null
              ? Center(
                  child: Text(_error!,
                      style: const TextStyle(color: Colors.red)))
              : Row(
                  children: [
                    Expanded(
                      flex: 2,
                      child: _buildBatchList(),
                    ),
                    if (_selectedBatchDetail != null || _detailLoading)
                      Expanded(
                        flex: 3,
                        child: _buildBatchDetail(),
                      ),
                  ],
                ),
    );
  }

  Widget _buildBatchList() {
    if (_batches.isEmpty) {
      return Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(Icons.layers_outlined, size: 64, color: Colors.white24),
            const SizedBox(height: 16),
            const Text(
              'No batches committed yet',
              style: TextStyle(color: Colors.white38, fontSize: 16),
            ),
          ],
        ),
      );
    }
    return ListView.builder(
      padding: const EdgeInsets.all(16),
      itemCount: _batches.length,
      itemBuilder: (context, index) {
        final batch = _batches[index];
        final batchIndex = batch['batch_index'] ?? index;
        final isSelected = _selectedBatchDetail != null &&
            _selectedBatchDetail!['batch']['batch_index'] == batchIndex;
        return GestureDetector(
          onTap: () => _fetchBatchDetail(batchIndex),
          child: Container(
            margin: const EdgeInsets.only(bottom: 12),
            padding: const EdgeInsets.all(16),
            decoration: BoxDecoration(
              color: isSelected
                  ? const Color(0xFF6C63FF).withOpacity(0.2)
                  : const Color(0xFF1A1A2E),
              borderRadius: BorderRadius.circular(14),
              border: Border.all(
                color: isSelected
                    ? const Color(0xFF6C63FF)
                    : const Color(0xFF2A2A4A),
                width: isSelected ? 2 : 1,
              ),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'Batch #$batchIndex',
                      style: const TextStyle(
                        color: Colors.white,
                        fontWeight: FontWeight.bold,
                        fontSize: 16,
                      ),
                    ),
                    Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 8, vertical: 3),
                      decoration: BoxDecoration(
                        color: Colors.green.withOpacity(0.15),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(color: Colors.green),
                      ),
                      child: const Text(
                        'COMMITTED',
                        style: TextStyle(
                          color: Colors.green,
                          fontSize: 10,
                          fontWeight: FontWeight.bold,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                Text(
                  'Txs: ${batch['tx_count']}',
                  style: const TextStyle(color: Colors.white54, fontSize: 13),
                ),
                const SizedBox(height: 4),
                Text(
                  batch['committed_at'] ?? batch['created_at'] ?? '',
                  style:
                      const TextStyle(color: Colors.white38, fontSize: 11),
                  overflow: TextOverflow.ellipsis,
                ),
              ],
            ),
          ),
        );
      },
    );
  }

  Widget _buildBatchDetail() {
    if (_detailLoading) {
      return const Center(
        child: CircularProgressIndicator(color: Color(0xFF6C63FF)),
      );
    }
    final batch = _selectedBatchDetail!['batch'];
    final intents = _selectedBatchDetail!['intents'] as List<dynamic>;
    return Container(
      margin: const EdgeInsets.all(16),
      padding: const EdgeInsets.all(20),
      decoration: BoxDecoration(
        color: const Color(0xFF1A1A2E),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0xFF6C63FF), width: 1),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Batch #${batch['batch_index']}',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 20,
                  fontWeight: FontWeight.bold,
                ),
              ),
              IconButton(
                icon: const Icon(Icons.close, color: Colors.white54),
                onPressed: () =>
                    setState(() => _selectedBatchDetail = null),
              ),
            ],
          ),
          const Divider(color: Color(0xFF2A2A4A)),
          const SizedBox(height: 8),
          _buildDetailRow('Tx Count', '${batch['tx_count']}'),
          _buildDetailRow('Relayer', batch['relayer_address'] ?? '-'),
          _buildDetailRow(
              'New State Root', batch['new_state_root'] ?? '-'),
          _buildDetailRow('Batch Hash', batch['batch_hash'] ?? '-'),
          _buildDetailRow('Tx Hash', batch['tx_hash'] ?? '-'),
          _buildDetailRow(
              'Committed At', batch['committed_at'] ?? '-'),
          const SizedBox(height: 16),
          Text(
            'Intents (${intents.length})',
            style: const TextStyle(
              color: Colors.white,
              fontSize: 16,
              fontWeight: FontWeight.bold,
            ),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: intents.isEmpty
                ? const Center(
                    child: Text('No intents in this batch',
                        style: TextStyle(color: Colors.white38)),
                  )
                : ListView.builder(
                    itemCount: intents.length,
                    itemBuilder: (context, i) {
                      final intent = intents[i];
                      return Container(
                        margin: const EdgeInsets.only(bottom: 8),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          color: const Color(0xFF0F0F1A),
                          borderRadius: BorderRadius.circular(10),
                          border: Border.all(
                              color: const Color(0xFF2A2A4A)),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              'From: ${intent['from_address']}',
                              style: const TextStyle(
                                  color: Colors.white70, fontSize: 12),
                              overflow: TextOverflow.ellipsis,
                            ),
                            Text(
                              'To: ${intent['to_address']}',
                              style: const TextStyle(
                                  color: Colors.white70, fontSize: 12),
                              overflow: TextOverflow.ellipsis,
                            ),
                            Text(
                              'Amount: ${intent['amount_wei']} wei',
                              style: const TextStyle(
                                  color: Colors.white54, fontSize: 11),
                            ),
                          ],
                        ),
                      );
                    },
                  ),
          ),
        ],
      ),
    );
  }

  Widget _buildDetailRow(String label, String value) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SizedBox(
            width: 110,
            child: Text(
              label,
              style: const TextStyle(color: Colors.white54, fontSize: 12),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: const TextStyle(color: Colors.white, fontSize: 12),
              overflow: TextOverflow.ellipsis,
            ),
          ),
        ],
      ),
    );
  }
}