// Brute force for USACO 2018 Open Silver "Lemonade Line" (n <= 8): try every arrival order; a cow joins
// iff at most w_i cows are already in line. Print the smallest final line.
#include <algorithm>
#include <iostream>
#include <numeric>
#include <vector>
using namespace std;

int main() {
    int n;
    cin >> n;
    vector<long long> w(n);
    for (auto &x : w) cin >> x;
    vector<int> p(n);
    iota(p.begin(), p.end(), 0);
    int best = n;
    do {
        int line = 0;
        for (int i : p)
            if (line <= w[i]) line++;
        best = min(best, line);
    } while (next_permutation(p.begin(), p.end()));
    cout << best << '\n';
    return 0;
}
