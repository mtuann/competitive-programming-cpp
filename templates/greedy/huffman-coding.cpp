// Template: Huffman Coding (optimal merge tree / optimal binary prefix code)
// Signal: "merge two piles, pay their total", "cut a stick, pay its length", "shortest prefix code",
//   minimize sum w[i] * depth[i] over binary trees with the symbols as leaves.
// Assumes: n >= 1 symbols with weights w[0..n-1] > 0 in a 0-based vector (symbol i = input position i);
//   the answer fits long long (it is at most sum(w) * ceil(log2 n), e.g. 2e14 * 18 for n = 2e5, w <= 1e9).
//   One symbol: cost 0 and the empty codeword "" (a problem that charges 1 bit for it adds that itself).
// Exposes: huffman_cost(w) -> the minimum total merge cost (= the minimum of sum w[i] * len[i]);
//          build_huffman_codes(w) -> that cost and one optimal codeword per symbol.
// Ties: the heap pops the smaller (weight, smallest symbol in the subtree) first, and the first tree
//   popped becomes the left child ('0'). Other tie rules give other codes with the same cost.
// Complexity: O(n log n) time, O(n) memory (codes: O(total code length) more).
// Main trap: an int total, or merging anything other than the two lightest trees.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/greedy/huffman-data-compression/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/greedy/huffman-data-compression/huffmancoding/

#include <iostream>
#include <queue>
#include <string>
#include <tuple>
#include <utility>
#include <vector>

using namespace std;

long long huffman_cost(const vector<long long>& w) {
    priority_queue<long long, vector<long long>, greater<long long>> pq(w.begin(), w.end());
    long long cost = 0;
    while (pq.size() > 1) {
        long long a = pq.top(); pq.pop();
        long long b = pq.top(); pq.pop();
        cost += a + b;  // every leaf under the new node goes one level deeper
        pq.push(a + b);
    }
    return cost;
}

struct HuffmanResult {
    long long cost = 0;
    vector<string> codes;
};

HuffmanResult build_huffman_codes(const vector<long long>& w) {
    int n = (int)w.size();
    HuffmanResult res;
    res.codes.assign(n, "");
    if (n <= 1) return res;
    // nodes 0..n-1 are the leaves (symbols), n..2n-2 the merges; the root is 2n-2
    vector<int> left(2 * n - 1, -1), right(2 * n - 1, -1);
    using Item = tuple<long long, int, int>;  // (weight, smallest symbol in the subtree, node)
    priority_queue<Item, vector<Item>, greater<Item>> pq;
    for (int i = 0; i < n; i++) pq.push({w[i], i, i});
    for (int u = n; u < 2 * n - 1; u++) {
        auto [wa, sa, a] = pq.top(); pq.pop();
        auto [wb, sb, b] = pq.top(); pq.pop();
        left[u] = a;
        right[u] = b;
        res.cost += wa + wb;
        pq.push({wa + wb, min(sa, sb), u});
    }
    vector<pair<int, string>> st = {{2 * n - 2, ""}};  // iterative DFS: left = '0', right = '1'
    while (!st.empty()) {
        auto [u, code] = st.back();
        st.pop_back();
        if (u < n) {
            res.codes[u] = code;
            continue;
        }
        st.push_back({right[u], code + '1'});
        st.push_back({left[u], code + '0'});
    }
    return res;
}

int main() {
    vector<long long> w = {45, 13, 12, 16, 9, 5};
    cout << huffman_cost(w) << '\n';  // 224
    HuffmanResult r = build_huffman_codes(w);
    for (const string& c : r.codes) cout << c << '\n';
    return 0;
}
