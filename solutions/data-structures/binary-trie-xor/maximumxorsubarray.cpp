// Problem: Maximum Xor Subarray
// Judge: CSES
// Source URL: https://cses.fi/problemset/task/1655
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/binary-trie-xor/maximumxorsubarray/
// Assumes: the template's convention (templates/data-structures/binary-trie-xor.cpp): bit 0 is the least
// significant, values use bits 29..0 (x <= 1e9 < 2^30), node 0 = root. The array is read as a[1..n];
// pref[0] = 0 and pref[r] = a[1] ^ ... ^ a[r], so xor(a[l..r]) = pref[r] ^ pref[l-1].

#include <array>
#include <iostream>
#include <vector>

using namespace std;

struct BinaryTrieXor {
    struct Node {
        array<int, 2> child = {-1, -1};
        int cnt = 0;
    };

    static constexpr int MAX_BIT = 29;
    vector<Node> trie = {Node()};

    void insert(int x) {
        int v = 0;
        ++trie[v].cnt;
        for (int bit = MAX_BIT; bit >= 0; --bit) {
            int b = (x >> bit) & 1;
            if (trie[v].child[b] == -1) {
                trie[v].child[b] = static_cast<int>(trie.size());
                trie.push_back(Node());
            }
            v = trie[v].child[b];
            ++trie[v].cnt;
        }
    }

    int max_xor_value(int x) const {  // the trie is never empty: pref[0] = 0 is inserted first
        int v = 0;
        int ans = 0;
        for (int bit = MAX_BIT; bit >= 0; --bit) {
            int b = (x >> bit) & 1;
            int to = trie[v].child[b ^ 1];
            if (to != -1 && trie[to].cnt > 0) {
                ans |= (1 << bit);
                v = to;
            } else {
                v = trie[v].child[b];
            }
        }
        return ans;
    }
};

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    int n;
    cin >> n;
    BinaryTrieXor trie;
    trie.trie.reserve(1 + 30 * (n + 1));
    trie.insert(0);  // pref[0]: the subarray may start at l = 1
    int pref = 0, best = 0;
    for (int r = 1; r <= n; ++r) {
        int a;
        cin >> a;
        pref ^= a;                                       // pref[r]
        best = max(best, trie.max_xor_value(pref));      // best pref[r] ^ pref[l-1], 1 <= l <= r
        trie.insert(pref);
    }
    cout << best << '\n';
    return 0;
}
