// Brute force for Luogu P3804: for every distinct substring, count its occurrences by a naive scan
// and take the largest count * length over the substrings that occur at least twice.
// Obviously correct, O(n^4) in the worst case; usable up to about n = 200.
#include <iostream>
#include <map>
#include <string>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    if (!(cin >> s)) return 0;

    map<string, long long> count;
    int n = static_cast<int>(s.size());
    for (int i = 0; i < n; ++i)
        for (int j = i + 1; j <= n; ++j) ++count[s.substr(i, j - i)];

    long long best = 0;
    for (const auto &entry : count)
        if (entry.second >= 2)
            best = max(best, entry.second * static_cast<long long>(entry.first.size()));

    cout << best << '\n';
    return 0;
}
