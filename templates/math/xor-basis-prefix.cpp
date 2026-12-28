// Template: prefix XOR basis with positions (maximum subset XOR of a[l..r], online, O(B) per query)
// Signal: many queries "maximum XOR of a subset of a[l..r]" (or "can a[l..r] make x?") on a fixed array.
// Assumes: positions 1..n (1-based, as judges give l and r); values below 2^(B + 1), B = max_bit;
// queries need 1 <= l <= r <= n after all n values are added in order.
// Exposes: PrefixXorBasis(n, max_bit): add(x) appends a[i] (i = 1, 2, ...), max_xor(l, r), can_make(l, r, x).
// Complexity: O(B) per add and per query; memory (n + 1) * (B + 1) * (8 + 4) bytes (about 120 MB for n = 5e5, B = 19).
// Main trap: keeping the OLDEST vector for a pivot (as a plain basis does) instead of the newest: then
// "pos >= l" throws away vectors that a[l..r] could still make.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/xor-basis/

#include <iostream>
#include <utility>
#include <vector>

using namespace std;

struct PrefixXorBasis {
    int max_bit, n = 0;
    vector<vector<unsigned long long>> vec;  // vec[r][b]: pivot-b vector of the basis of a[1..r]
    vector<vector<int>> pos;                 // pos[r][b]: its position tag (0 = none)

    PrefixXorBasis(int n_max, int max_bit) : max_bit(max_bit) {
        vec.reserve(n_max + 1);
        pos.reserve(n_max + 1);
        vec.emplace_back(max_bit + 1, 0);
        pos.emplace_back(max_bit + 1, 0);
    }

    void add(unsigned long long x) {
        ++n;
        vec.push_back(vec.back());
        pos.push_back(pos.back());
        auto& v = vec.back();
        auto& p = pos.back();
        int at = n;
        for (int b = max_bit; b >= 0 && x; --b) {
            if (((x >> b) & 1ULL) == 0) continue;
            if (v[b] == 0) {
                v[b] = x;
                p[b] = at;
                return;
            }
            if (p[b] < at) {  // keep the newer vector at this pivot, carry the older one down
                swap(v[b], x);
                swap(p[b], at);
            }
            x ^= v[b];
        }
    }

    unsigned long long max_xor(int l, int r) const {
        unsigned long long ans = 0;
        for (int b = max_bit; b >= 0; --b)
            if (pos[r][b] >= l && (ans ^ vec[r][b]) > ans) ans ^= vec[r][b];
        return ans;
    }

    bool can_make(int l, int r, unsigned long long x) const {
        for (int b = 63; b >= 0; --b) {
            if (((x >> b) & 1ULL) == 0) continue;
            if (b > max_bit || pos[r][b] < l) return false;
            x ^= vec[r][b];
        }
        return true;
    }
};

int main() {
    // a = 8 2 14 12 (1-based): the maximum subset XOR of a[l..4] for l = 1..4.
    PrefixXorBasis pb(4, 3);
    for (unsigned long long x : {8ULL, 2ULL, 14ULL, 12ULL}) pb.add(x);
    cout << pb.max_xor(1, 4) << ' ' << pb.max_xor(2, 4) << ' ' << pb.max_xor(3, 4) << ' ' << pb.max_xor(4, 4) << '\n';  // 14 14 14 12
    return 0;
}
