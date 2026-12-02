// Test generator for CSES 1094 Increasing Array (1 <= n <= 2e5, 1 <= x_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then x_1 .. x_n.
//   small  n <= 8 (readable); modes: values 1..6, all equal, values up to 1e9, or 1e9 first then tiny values
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 2e5; shape by seed % 4: 0 random, 1 1e9 then all 1 (answer about 2e14),
//          2 strictly decreasing from 1e9, 3 already sorted (answer 0)
// Edge cases:
//   1. n = 1 (answer 0)
//   2. n = 1, x = 1e9 (answer 0)
//   3. all values equal (answer 0)
//   4. already strictly increasing (answer 0)
//   5. strictly decreasing 5 4 3 2 1 (answer 10)
//   6. 1e9 first, then seven 1s: the answer 6999999993 overflows int
//   7. strictly decreasing from 1e9 (answer 28, every value is raised)
//   8. equal neighbours after a drop: 3 1 3 1 3 (answer 4)
//   9. n = 2, a drop by one: 2 1 (answer 1)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

void print(const vector<long long> &x) {
    cout << x.size() << '\n';
    for (size_t i = 0; i < x.size(); ++i) cout << x[i] << (i + 1 < x.size() ? ' ' : '\n');
}

bool edge(int c) {
    const long long B = 1000000000;
    vector<long long> x;
    switch (c) {
        case 1: x = {1}; break;
        case 2: x = {B}; break;
        case 3: x = {4, 4, 4, 4, 4}; break;
        case 4: x = {1, 2, 3, 4, 5}; break;
        case 5: x = {5, 4, 3, 2, 1}; break;
        case 6: x = {B, 1, 1, 1, 1, 1, 1, 1}; break;
        case 7: for (int i = 0; i < 8; ++i) x.push_back(B - i); break;
        case 8: x = {3, 1, 3, 1, 3}; break;
        case 9: x = {2, 1}; break;
        default: return false;
    }
    print(x);
    return true;
}

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    ios::sync_with_stdio(false);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<long long> x;
    if (mode == "max") {
        const int N = 200000;
        const long long B = 1000000000;
        int shape = seed % 4;
        for (int i = 0; i < N; ++i) {
            if (shape == 0) x.push_back(rnd(1, B));
            else if (shape == 1) x.push_back(i == 0 ? B : 1);
            else if (shape == 2) x.push_back(B - i);
            else x.push_back(i + 1);
        }
    } else {
        int n = rnd(1, 8);
        int mode_ = rnd(0, 19);
        long long v = rnd(1, 5);
        for (int i = 0; i < n; ++i) {
            if (mode_ < 4) x.push_back(i == 0 ? 1000000000 : rnd(1, 3));  // huge first value: overflow
            else if (mode_ < 7) x.push_back(v);                           // all equal
            else if (mode_ < 10) x.push_back(rnd(1, 1000000000));
            else x.push_back(rnd(1, 6));
        }
    }
    print(x);
    return 0;
}
