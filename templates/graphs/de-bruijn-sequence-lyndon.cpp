// Template: k-ary de Bruijn sequence of order n, lexicographically smallest (Fredricksen-Kessler-Maiorana:
//           concatenate, in lexicographic order, the Lyndon words whose length divides n)
// Signal: "alphabet of k symbols", "the lexicographically smallest sequence containing every word of length n",
//         "Cracking the Safe" (digits 0..k-1, the last n typed are checked).
// Assumes: k >= 1, n >= 1, k^n fits in memory; symbols are the integers 0..k-1; the result is a 0-based vector.
// Exposes: vector<int> de_bruijn_cycle(int k, int n): the cyclic sequence, length k^n, starting with n zeros;
//          vector<int> de_bruijn_linear(int k, int n): the cycle plus its first n - 1 symbols, length k^n + n - 1,
//          in which every word of length n occurs exactly once; both are the lexicographically smallest.
// Complexity: O(k^n) time (amortised O(1) per symbol), O(k^n) memory for the output, recursion depth n + 1.
// Main trap: the Lyndon words are those whose length p DIVIDES n; appending every prenecklace gives too much.
// Demo input: k n. Demo output: the linear sequence, symbols separated by nothing when k <= 10.
// Links:
//   Topic: https://mtuann.github.io/competitive-programming-cpp/topics/graphs/de-bruijn-sequence/

#include <iostream>
#include <vector>

using namespace std;

struct LyndonDeBruijn {
    int k, n;
    vector<int> a, out;
    void gen(int t, int p) {  // a[1..t-1] is a prenecklace whose longest Lyndon prefix has length p
        if (t > n) {
            if (n % p == 0)
                for (int i = 1; i <= p; ++i) out.push_back(a[i]);
            return;
        }
        a[t] = a[t - p];
        gen(t + 1, p);
        for (int c = a[t - p] + 1; c < k; ++c) {
            a[t] = c;
            gen(t + 1, t);
        }
    }
};

vector<int> de_bruijn_cycle(int k, int n) {
    if (k == 1) return vector<int>(1, 0);
    LyndonDeBruijn g{k, n, vector<int>(n + 1, 0), {}};
    g.gen(1, 1);
    return g.out;
}

vector<int> de_bruijn_linear(int k, int n) {
    vector<int> s = de_bruijn_cycle(k, n);
    for (int i = 0; i < n - 1; ++i) s.push_back(s[i]);
    return s;
}

int main() {
    int k, n;
    if (!(cin >> k >> n)) return 0;
    for (int c : de_bruijn_linear(k, n)) cout << c;
    cout << '\n';
    return 0;
}
