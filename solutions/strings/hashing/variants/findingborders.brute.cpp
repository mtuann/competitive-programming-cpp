// Brute force for CSES 1732 Finding Borders: compare prefix and suffix of every length letter by letter.
// O(n^2); exact, no hashing.
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    cin >> s;
    int n = (int)s.size();
    for (int len = 1; len < n; ++len) {
        bool ok = true;
        for (int i = 0; i < len && ok; ++i) ok = s[i] == s[n - len + i];
        if (ok) cout << len << ' ';
    }
    cout << '\n';
    return 0;
}
