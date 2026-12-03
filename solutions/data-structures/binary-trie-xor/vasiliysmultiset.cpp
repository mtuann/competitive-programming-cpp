// Problem: Vasiliy's Multiset
// Judge: Codeforces
// Source URL: https://codeforces.com/problemset/problem/706/D
// Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/binary-trie-xor/vasiliysmultiset/
// Assumes: the template's convention (templates/data-structures/binary-trie-xor.cpp): bit 0 is the least
// significant, every value uses bits 30..0 (x <= 1e9 < 2^30, so bit 30 is always 0), node 0 = root,
// cnt = values below a node (multiset). The multiset starts as {0}, and 0 is never erased (x >= 1).

#include <array>
#include <iostream>
#include <vector>

using namespace std;

struct BinaryTrieXor {
    struct Node {
        array<int, 2> child = {-1, -1};
        int cnt = 0;
    };

    static constexpr int MAX_BIT = 30;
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

    void erase_one(int x) {  // the statement guarantees that x is present
        int v = 0;
        --trie[v].cnt;
        for (int bit = MAX_BIT; bit >= 0; --bit) {
            v = trie[v].child[(x >> bit) & 1];
            --trie[v].cnt;
        }
    }

    int max_xor_value(int x) const {  // never empty here: 0 is always stored
        int v = 0;
        int ans = 0;
        for (int bit = MAX_BIT; bit >= 0; --bit) {
            int b = (x >> bit) & 1;
            int want = b ^ 1;
            int to = trie[v].child[want];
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

    int q;
    cin >> q;

    BinaryTrieXor trie;
    trie.trie.reserve(1 + 31 * (q + 1));  // never reallocates: at most 31 new nodes per insert
    trie.insert(0);

    while (q--) {
        char type;
        int x;
        cin >> type >> x;
        if (type == '+') {
            trie.insert(x);
        } else if (type == '-') {
            trie.erase_one(x);
        } else {
            cout << trie.max_xor_value(x) << '\n';
        }
    }
    return 0;
}
