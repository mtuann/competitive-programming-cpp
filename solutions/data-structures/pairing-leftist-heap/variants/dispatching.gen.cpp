// Test generator for Luogu P1552 Dispatching (N <= 1e5, M <= 1e9, B_i < i, 1 <= C_i <= M, 1 <= L_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small).
//   small  N <= 8, M <= 20, random tree with B_i < i, salaries 1..M, leadership 1..20
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    N = 1e5, M = 1e9; shape by seed % 4: 0 random tree, random salaries; 1 a path 1-2-...-N with
//          salaries 1e9 / 2..1e9 (each node pops: the heaps stay large); 2 a star under the Master with
//          small salaries and a huge budget (no pops, one heap of 1e5); 3 a caterpillar (path of N / 2
//          with one leaf per path node), salaries increasing with depth
// Edge cases:
//   1. N = 1: the Master alone (C = M fits)
//   2. N = 1 with C = M = 1e9 and L = 1e9 (answer 1e9)
//   3. every salary equals M: at most one ninja per manager
//   4. the budget is exactly the sum of all salaries (no pop; sum == M must not pop)
//   5. a deep subtree with low leadership and a leaf manager with high leadership
//   6. overflow: 2000 ninjas on a path, salaries 2e6, L = 1e9 (answer 500 * 1e9 = 5e11 > 2^31), plus three
//      children of the Master with salary 1e9 (the Master's sum reaches about 4e9 > 2^31 before the pops)
//   7. one merge pushes the sum over by several salaries (needs "while", not "if")
//   8. the statement sample
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>
using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

struct Ninja {
    int b;
    long long c, l;
};
void print(long long m, const vector<Ninja>& v) {
    string out = to_string(v.size()) + " " + to_string(m) + "\n";
    for (auto& x : v) out += to_string(x.b) + " " + to_string(x.c) + " " + to_string(x.l) + "\n";
    cout << out;
}

bool edge(int k) {
    switch (k) {
        case 1: print(5, {{0, 5, 3}}); break;
        case 2: print(1000000000, {{0, 1000000000, 1000000000}}); break;
        case 3: print(7, {{0, 7, 2}, {1, 7, 5}, {1, 7, 1}, {2, 7, 9}, {2, 7, 3}}); break;
        case 4: print(15, {{0, 1, 2}, {1, 2, 1}, {1, 3, 1}, {2, 4, 1}, {3, 5, 1}}); break;
        case 5: {
            vector<Ninja> v = {{0, 1, 1}};
            for (int i = 2; i <= 6; ++i) v.push_back({i - 1, 1, 1});
            v.push_back({1, 2, 4});
            print(6, v);
            break;
        }
        case 6: {
            vector<Ninja> v;
            for (int i = 1; i <= 2000; ++i) v.push_back({i - 1, 2000000, 1000000000});
            for (int i = 0; i < 3; ++i) v.push_back({1, 1000000000, 1});
            print(1000000000, v);
            break;
        }
        case 7: print(10, {{0, 1, 1}, {1, 4, 3}, {2, 4, 1}, {3, 4, 1}, {1, 5, 2}, {5, 9, 1}}); break;
        case 8: print(4, {{0, 3, 3}, {1, 3, 5}, {2, 2, 2}, {1, 2, 4}, {2, 3, 1}}); break;
        default: return false;
    }
    return true;
}

int main(int argc, char** argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    if (mode == "edge") return edge((int)seed) ? 0 : 3;
    vector<Ninja> v;
    if (mode == "max") {
        const int N = 100000;
        const long long M = 1000000000;
        int shape = seed % 4;
        for (int i = 1; i <= N; ++i) {
            Ninja x;
            x.l = rnd(1, 1000000000);
            if (shape == 0) x.b = i == 1 ? 0 : (int)rnd(1, i - 1), x.c = rnd(1, M);
            else if (shape == 1) x.b = i - 1, x.c = rnd(M / 20000, M / 2000);
            else if (shape == 2) x.b = i == 1 ? 0 : 1, x.c = rnd(1, 10000);
            else x.b = i == 1 ? 0 : (i % 2 == 0 ? (i > 2 ? i - 2 : 1) : i - 1), x.c = min(M, (long long)i * 5000 + rnd(0, 999));
            v.push_back(x);
        }
        print(M, v);
        return 0;
    }
    int n = rnd(1, 8);
    long long m = rnd(1, 20);
    for (int i = 1; i <= n; ++i) v.push_back({i == 1 ? 0 : (int)rnd(1, i - 1), rnd(1, m), rnd(1, 20)});
    print(m, v);
    return 0;
}
