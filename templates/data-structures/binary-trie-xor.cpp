// Template: Binary Trie / XOR Queries
// Signal: dynamic insert / erase-one / best-xor query over one multiset of
// non-negative integers under one fixed bit width.
// Assumes: 0 <= x < 2^(max_bit + 1) and max_bit <= 30 (int values); bit 0 is the
// least significant; every value is stored with the same width B = max_bit + 1,
// read from bit max_bit down to bit 0. Node 0 is the root (the empty prefix);
// child -1 = missing. cnt[v] = number of stored values below v (a multiset), so
// erase only decrements counts and a branch with cnt 0 is dead.
// Exposes: BinaryTrieXor with insert(), erase_one(), count_value(), empty(),
// max_xor_value(), min_xor_value() and count_xor_less().
// Complexity: O(B) time per operation; at most 1 + B * (number of inserts)
// nodes of 12 bytes each.
// Main trap: a node that exists but has cnt 0, mixed bit widths, an empty trie.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/data-structures/binary-trie-xor/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/data-structures/binary-trie-xor/vasiliysmultiset/

#include <array>
#include <iostream>
#include <vector>

using namespace std;

struct BinaryTrieXor {
    struct Node {
        array<int, 2> child = {-1, -1};
        int cnt = 0;
    };

    int max_bit;
    vector<Node> trie;

    explicit BinaryTrieXor(int max_bit = 30) : max_bit(max_bit), trie(1) {}

    bool empty() const { return trie[0].cnt == 0; }

    void insert(int x) {
        int v = 0;
        ++trie[v].cnt;
        for (int bit = max_bit; bit >= 0; --bit) {
            int b = (x >> bit) & 1;
            if (trie[v].child[b] == -1) {
                trie[v].child[b] = static_cast<int>(trie.size());
                trie.push_back(Node());
            }
            v = trie[v].child[b];
            ++trie[v].cnt;
        }
    }

    int count_value(int x) const {
        int v = 0;
        for (int bit = max_bit; bit >= 0; --bit) {
            int to = trie[v].child[(x >> bit) & 1];
            if (to == -1 || trie[to].cnt == 0) return 0;
            v = to;
        }
        return trie[v].cnt;
    }

    bool erase_one(int x) {
        if (count_value(x) == 0) return false;
        int v = 0;
        --trie[v].cnt;
        for (int bit = max_bit; bit >= 0; --bit) {
            v = trie[v].child[(x >> bit) & 1];
            --trie[v].cnt;
        }
        return true;
    }

    // max over stored y of x ^ y; -1 if the trie is empty.
    int max_xor_value(int x) const {
        if (empty()) return -1;
        int v = 0;
        int ans = 0;
        for (int bit = max_bit; bit >= 0; --bit) {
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

    // min over stored y of x ^ y; -1 if the trie is empty.
    int min_xor_value(int x) const {
        if (empty()) return -1;
        int v = 0;
        int ans = 0;
        for (int bit = max_bit; bit >= 0; --bit) {
            int b = (x >> bit) & 1;
            int to = trie[v].child[b];
            if (to != -1 && trie[to].cnt > 0) {
                v = to;
            } else {
                ans |= (1 << bit);
                v = trie[v].child[b ^ 1];
            }
        }
        return ans;
    }

    // number of stored y (with multiplicity) such that (x ^ y) < k; 0 <= k < 2^(max_bit + 1).
    int count_xor_less(int x, int k) const {
        int v = 0;
        int total = 0;
        for (int bit = max_bit; bit >= 0; --bit) {
            int b = (x >> bit) & 1;
            if ((k >> bit) & 1) {
                int same = trie[v].child[b];
                if (same != -1) total += trie[same].cnt;
                v = trie[v].child[b ^ 1];
            } else {
                v = trie[v].child[b];
            }
            if (v == -1) return total;
        }
        return total;
    }
};

int main() {
    BinaryTrieXor trie(2);  // 3-bit values 0..7, the worked example of the page
    trie.insert(5);
    trie.insert(2);
    trie.insert(6);
    cout << trie.max_xor_value(3) << '\n';  // 6 = 3 ^ 5
    trie.erase_one(5);
    cout << trie.max_xor_value(3) << '\n';  // 5 = 3 ^ 6
    cout << trie.min_xor_value(3) << '\n';  // 1 = 3 ^ 2
    cout << trie.count_xor_less(3, 5) << '\n';  // 1: only 3 ^ 2 = 1 < 5
    return 0;
}
