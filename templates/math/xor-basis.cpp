// Template: XOR basis (linear basis over GF(2)) of 64-bit masks
// Signal: the task asks about the XOR of SOME SUBSET of numbers: the maximum (or minimum) subset XOR,
// whether a value is a subset XOR, how many distinct subset XORs / how many subsets give x, the k-th
// smallest subset XOR.
// Assumes: values are unsigned and below 2^(max_bit + 1) (max_bit = 60 covers 10^18); bit 0 is the
// least significant; basis[b] is the stored vector whose highest set bit is b, or 0 if there is none.
// Exposes: XorBasis(max_bit): insert(x) -> true if x was independent (the rank grew),
//          can_make(x), max_xor(), dimension(), inserted (how many numbers went in),
//          min_nonzero(), kth(k) (k-th smallest value of the span, k = 0 gives 0), merge(other).
//          Subsets of the inserted numbers with XOR x: 2^(inserted - dimension()) if can_make(x), else 0.
// Complexity: O(max_bit) per insert / query; kth and min_nonzero O(max_bit^2); memory max_bit + 1 words.
// Main trap: taking every basis vector in max_xor (take one only if it makes ans larger), and a bit
// width too small for the values (int, or max_bit = 31 for numbers up to 10^18).
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/math/xor-basis/
//   Note: https://mtuann.github.io/competitive-programming-cpp/practice/ladders/math/xor-basis/xmax/

#include <iostream>
#include <vector>

using namespace std;

using ull = unsigned long long;

struct XorBasis {
    int max_bit;
    vector<ull> basis;
    long long inserted = 0;

    explicit XorBasis(int max_bit = 60) : max_bit(max_bit), basis(max_bit + 1, 0) {}

    bool insert(ull x) {
        ++inserted;
        for (int bit = max_bit; bit >= 0; --bit) {
            if (((x >> bit) & 1ULL) == 0) continue;
            if (basis[bit] == 0) {
                basis[bit] = x;
                return true;
            }
            x ^= basis[bit];
        }
        return false;  // x reduced to 0: it was already a subset XOR
    }

    bool can_make(ull x) const {
        for (int bit = 63; bit >= 0; --bit) {
            if (((x >> bit) & 1ULL) == 0) continue;
            if (bit > max_bit || basis[bit] == 0) return false;
            x ^= basis[bit];
        }
        return true;
    }

    ull max_xor() const {
        ull ans = 0;
        for (int bit = max_bit; bit >= 0; --bit)
            if ((ans ^ basis[bit]) > ans) ans ^= basis[bit];
        return ans;
    }

    int dimension() const {
        int dim = 0;
        for (ull v : basis) dim += (v != 0);
        return dim;
    }

    // Reduced basis: every pivot bit is set in exactly one vector. Listed by increasing pivot.
    vector<ull> reduced() const {
        vector<ull> b = basis;
        for (int i = 0; i <= max_bit; ++i) {
            if (b[i] == 0) continue;
            for (int j = i + 1; j <= max_bit; ++j)
                if ((b[j] >> i) & 1ULL) b[j] ^= b[i];
        }
        vector<ull> out;
        for (int i = 0; i <= max_bit; ++i)
            if (b[i]) out.push_back(b[i]);
        return out;
    }

    // k-th smallest element of the span (0-based: kth(0) = 0), for 0 <= k < 2^dimension().
    ull kth(ull k) const {
        vector<ull> r = reduced();
        ull ans = 0;
        for (size_t i = 0; i < r.size(); ++i)
            if ((k >> i) & 1ULL) ans ^= r[i];
        return ans;
    }

    // Smallest nonzero element of the span (0 if the span is {0}).
    ull min_nonzero() const {
        vector<ull> r = reduced();
        return r.empty() ? 0 : r[0];
    }

    // Afterwards the basis covers the inputs of both, and inserted counts all of them.
    void merge(const XorBasis& other) {
        long long total = inserted + other.inserted;
        for (ull v : other.basis)
            if (v) insert(v);
        inserted = total;
    }
};

int main() {
    // The worked example of the topic page: 8, 2, 14, 12 -> basis {8, 6, 2}, 12 is dependent, max 14.
    XorBasis basis(3);
    for (ull x : {8ULL, 2ULL, 14ULL, 12ULL}) cout << x << (basis.insert(x) ? " new\n" : " dependent\n");
    cout << "max " << basis.max_xor() << ", rank " << basis.dimension() << ", can_make(4) " << basis.can_make(4)
         << ", can_make(5) " << basis.can_make(5) << ", kth(3) " << basis.kth(3) << '\n';
    return 0;
}
