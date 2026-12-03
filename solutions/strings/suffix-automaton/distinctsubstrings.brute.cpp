// Brute force for CSES Distinct Substrings: insert every substring into a set and print its size.
// Obviously correct, O(n^2) substrings of total length O(n^3); usable up to about n = 400.
#include <iostream>
#include <set>
#include <string>

using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    if (!(cin >> s)) return 0;

    set<string> seen;
    for (int i = 0; i < static_cast<int>(s.size()); ++i)
        for (int j = i + 1; j <= static_cast<int>(s.size()); ++j) seen.insert(s.substr(i, j - i));

    cout << seen.size() << '\n';
    return 0;
}
