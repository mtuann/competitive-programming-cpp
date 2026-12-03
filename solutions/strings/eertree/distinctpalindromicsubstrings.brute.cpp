// Brute force for Timus 1960: for every prefix, insert every palindromic substring that ends at
// the new position into a set and print the set size. O(n^3) with the string copies, exact up to
// about n = 400.
#include <iostream>
#include <set>
#include <string>

using namespace std;

bool is_pal(const string &t) {
    for (int i = 0, j = (int)t.size() - 1; i < j; ++i, --j)
        if (t[i] != t[j]) return false;
    return true;
}

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    string s;
    if (!(cin >> s)) return 0;

    set<string> seen;
    for (int i = 0; i < (int)s.size(); ++i) {
        for (int j = 0; j <= i; ++j) {
            string t = s.substr(j, i - j + 1);
            if (is_pal(t)) seen.insert(t);
        }
        if (i) cout << ' ';
        cout << (int)seen.size();
    }
    cout << '\n';
    return 0;
}
