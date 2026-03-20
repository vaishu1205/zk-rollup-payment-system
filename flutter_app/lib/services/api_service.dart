import 'dart:convert';
import 'package:http/http.dart' as http;

const String _baseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: 'http://localhost:4000',
);

class ApiService {
  final String baseUrl;

  ApiService({String? baseUrl}) : baseUrl = baseUrl ?? _baseUrl;

  Future<Map<String, dynamic>> getDeposit(String address) async {
    final response = await http.get(Uri.parse('$baseUrl/deposits/$address'));
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    }
    throw Exception('Failed to get deposit: ${response.body}');
  }

  Future<Map<String, dynamic>> getRollupState() async {
    final response = await http.get(Uri.parse('$baseUrl/state'));
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    }
    throw Exception('Failed to get rollup state: ${response.body}');
  }

  Future<Map<String, dynamic>> submitIntent(
      String from, String to, String amountWei) async {
    final response = await http.post(
      Uri.parse('$baseUrl/intents'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'fromAddress': from,
        'toAddress': to,
        'amountWei': amountWei,
      }),
    );
    if (response.statusCode == 201) {
      return jsonDecode(response.body);
    }
    throw Exception(jsonDecode(response.body)['error'] ?? 'Failed to submit intent');
  }

  Future<List<dynamic>> getIntents({String? address, String? status}) async {
    String url = '$baseUrl/intents';
    final params = <String, String>{};
    if (address != null) params['address'] = address;
    if (status != null) params['status'] = status;
    if (params.isNotEmpty) {
      url += '?' + params.entries.map((e) => '${e.key}=${e.value}').join('&');
    }
    final response = await http.get(Uri.parse(url));
    if (response.statusCode == 200) {
      return jsonDecode(response.body)['intents'];
    }
    throw Exception('Failed to get intents: ${response.body}');
  }

  Future<List<dynamic>> getBatches() async {
    final response = await http.get(Uri.parse('$baseUrl/batches'));
    if (response.statusCode == 200) {
      return jsonDecode(response.body)['batches'];
    }
    throw Exception('Failed to get batches: ${response.body}');
  }

  Future<Map<String, dynamic>> getBatchDetail(int batchIndex) async {
    final response =
        await http.get(Uri.parse('$baseUrl/batches/$batchIndex'));
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    }
    throw Exception('Failed to get batch detail: ${response.body}');
  }
}