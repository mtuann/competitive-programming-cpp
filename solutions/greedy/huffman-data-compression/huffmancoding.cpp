// Problem: Huffman Coding Benchmark
// Judge: Repo benchmark
// Source URL: https://algs4.cs.princeton.edu/code/javadoc/edu/princeton/cs/algs4/Huffman.html
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/greedy/huffman-data-compression/huffmancoding/
// Input: n (1 <= n <= 2e5), then n frequencies 1 <= f_i <= 1e9 (symbol i = position i, 0-based in code).
// Output: the minimum weighted code length sum f_i * len_i, then one codeword per symbol; the empty
// codeword of a single symbol is printed as "-". Any optimal prefix code is accepted (see the checker).

#include <iostream>
#include <queue>
#include <string>
#include <tuple>
#include <utility>
#include <vector>

using namespace std;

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
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<long long> freq(n);
    for (long long& f : freq) cin >> f;

    HuffmanResult r = build_huffman_codes(freq);
    cout << r.cost << '\n';
    for (const string& code : r.codes) cout << (code.empty() ? "-" : code) << '\n';
    return 0;
}
