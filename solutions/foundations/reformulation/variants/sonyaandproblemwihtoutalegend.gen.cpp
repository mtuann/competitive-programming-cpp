// Test generator for Codeforces 713C - Sonya and Problem Wihtout a Legend (1 <= n <= 3000, 1 <= a_i <= 1e9).
// Usage: ./gen <seed> [small|edge|max]   (default small). Prints n, then a_1 .. a_n.
//   small  n <= 8; values by seed % 3: in [1, 12], in [1, 4] (many ties), or near a line i + [1, 3]
//   edge   edge case number <seed> from the list below; exit code 3 after the last one
//   max    n = 3000; shape by seed % 3: random in [1, 1e9], decreasing from 1e9, all equal to 1e9
// Edge cases:
//   1. official sample 1 (answer 9; without the shift a_i - i the same DP prints 7)
//   2. official sample 2 (answer 12)
//   3. n = 1 (answer 0)
//   4. already strictly increasing 1 2 3 4 5 (answer 0)
//   5. all equal 7 7 7 7 7 (answer 6: non-decreasing is not enough)
//   6. 1 1 (answer 1)
//   7. 1 1 1: an optimal target goes down to 0 (0 1 2, answer 2)
//   8. zigzag 1 10 1 10 1 10 1 10
//   9. 1e9 three times, then 1 three times (answer 3000000006, above 32 bits)
//  10. n = 3000, a_i = 3001 - i (decreasing; long rows)
//  11. n = 40, random values in [1, 5] (many ties)
//  12. 5 1 (answer 5)
//  13. 3 3 1: the optimum 2 3 4 uses the value 2, which is not an input value (answer 4)
#include <cstdlib>
#include <iostream>
#include <random>
#include <string>
#include <vector>

using namespace std;

mt19937_64 rng;
long long rnd(long long lo, long long hi) { return lo + (long long)(rng() % (unsigned long long)(hi - lo + 1)); }

int main(int argc, char **argv) {
    long long seed = argc > 1 ? atoll(argv[1]) : 1;
    string mode = argc > 2 ? argv[2] : "small";
    rng.seed(seed);
    const long long E9 = 1000000000;
    vector<long long> a;
    if (mode == "edge") {
        switch (seed) {
            case 1: a = {2, 1, 5, 11, 5, 9, 11}; break;
            case 2: a = {5, 4, 3, 2, 1}; break;
            case 3: a = {1}; break;
            case 4: a = {1, 2, 3, 4, 5}; break;
            case 5: a = {7, 7, 7, 7, 7}; break;
            case 6: a = {1, 1}; break;
            case 7: a = {1, 1, 1}; break;
            case 8: a = {1, 10, 1, 10, 1, 10, 1, 10}; break;
            case 9: a = {E9, E9, E9, 1, 1, 1}; break;
            case 10: for (int i = 1; i <= 3000; ++i) a.push_back(3001 - i); break;
            case 11: for (int i = 0; i < 40; ++i) a.push_back(rnd(1, 5)); break;
            case 12: a = {5, 1}; break;
            case 13: a = {3, 3, 1}; break;
            default: return 3;
        }
    } else if (mode == "max") {
        int shape = (int)(seed % 3);
        for (int i = 0; i < 3000; ++i) a.push_back(shape == 0 ? rnd(1, E9) : shape == 1 ? E9 - i : E9);
    } else {
        int n = (int)rnd(1, 8);
        int shape = (int)(seed % 3);
        for (int i = 1; i <= n; ++i) a.push_back(shape == 0 ? rnd(1, 12) : shape == 1 ? rnd(1, 4) : i + rnd(1, 3));
    }
    cout << a.size() << '\n';
    for (size_t i = 0; i < a.size(); ++i) cout << a[i] << (i + 1 < a.size() ? ' ' : '\n');
    return 0;
}
