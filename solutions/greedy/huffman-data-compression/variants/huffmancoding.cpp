// Problem: Huffman Coding Benchmark (variant: two queues after one sort)
// Judge: Repo benchmark
// Source URL: https://algs4.cs.princeton.edu/code/javadoc/edu/princeton/cs/algs4/Huffman.html
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/greedy/huffman-data-compression/huffmancoding/
// Input: n (1 <= n <= 2e5), then n frequencies 1 <= f_i <= 1e9 (symbol i = position i, 0-based in code).
// Output: the minimum weighted code length sum f_i * len_i, then one codeword per symbol; the empty
// codeword of a single symbol is printed as "-". Any optimal prefix code is accepted (see the checker).
// Idea: sort the leaves once by weight into queue A. Merged trees are created with non-decreasing weights
// (each merge takes the two smallest trees left), so queue B of merged trees stays sorted without a heap. The
// two smallest trees are always among the fronts of A and B: take the smaller front twice, merge, append to B.
// Complexity: O(n log n) for the sort, then O(n) for the merges; codes in O(total codeword length); O(n) memory.

#include <algorithm>
#include <iostream>
#include <numeric>
#include <string>
#include <utility>
#include <vector>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    vector<long long> w(2 * n - 1, 0);  // nodes 0..n-1 are the leaves, n..2n-2 the merges
    for (int i = 0; i < n; ++i) cin >> w[i];
    if (n == 1) {
        cout << 0 << '\n' << '-' << '\n';
        return 0;
    }
    vector<int> a(n);  // queue A: the leaves sorted by (weight, symbol)
    iota(a.begin(), a.end(), 0);
    stable_sort(a.begin(), a.end(), [&](int x, int y) { return w[x] < w[y]; });
    vector<int> b;  // queue B: merged nodes, weights non-decreasing
    b.reserve(n - 1);
    size_t ia = 0, ib = 0;
    auto pop_smallest = [&]() {
        if (ib == b.size() || (ia < a.size() && w[a[ia]] <= w[b[ib]])) return a[ia++];
        return b[ib++];
    };
    vector<int> left(2 * n - 1, -1), right(2 * n - 1, -1);
    long long cost = 0;
    for (int u = n; u < 2 * n - 1; ++u) {
        int x = pop_smallest();
        int y = pop_smallest();
        left[u] = x, right[u] = y;
        w[u] = w[x] + w[y];
        cost += w[u];
        b.push_back(u);
    }
    vector<string> codes(n);
    vector<pair<int, string>> st = {{2 * n - 2, ""}};  // iterative DFS: left = '0', right = '1'
    while (!st.empty()) {
        auto [u, code] = st.back();
        st.pop_back();
        if (u < n) {
            codes[u] = code;
            continue;
        }
        st.push_back({right[u], code + '1'});
        st.push_back({left[u], code + '0'});
    }
    string out = to_string(cost) + '\n';
    for (const string& c : codes) out += c + '\n';
    cout << out;
    return 0;
}
