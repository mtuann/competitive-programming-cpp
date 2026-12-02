// Brute force for CSES 1629 Movie Festival: try every subset of movies.
// O(2^n * n log n): only for tiny n, but obviously correct, so we trust it on random small tests.
#include <algorithm>
#include <iostream>
#include <utility>
#include <vector>

using namespace std;

int main() {
    int n;
    cin >> n;
    vector<pair<long long, long long>> movies(n);
    for (auto &[start, finish] : movies) cin >> start >> finish;

    int best = 0;
    for (int mask = 0; mask < (1 << n); ++mask) {
        vector<pair<long long, long long>> chosen;
        for (int i = 0; i < n; ++i)
            if (mask >> i & 1) chosen.push_back(movies[i]);
        sort(chosen.begin(), chosen.end());  // by start time
        bool ok = true;
        for (int i = 0; i + 1 < (int)chosen.size(); ++i)
            if (chosen[i].second > chosen[i + 1].first) ok = false;  // overlap (touching is fine)
        if (ok) best = max(best, (int)chosen.size());
    }
    cout << best << '\n';
    return 0;
}
