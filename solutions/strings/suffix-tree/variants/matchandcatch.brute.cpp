// Brute force for Codeforces 427D Match & Catch: for every length from 1 up, for every substring of s1
// of that length, count its occurrences in s1 and in s2 by direct comparison.
#include <iostream>
#include <string>
using namespace std;

int occurrences(const string &s, const string &p) {
    int c = 0;
    for (size_t i = 0; i + p.size() <= s.size(); ++i) c += s.compare(i, p.size(), p) == 0;
    return c;
}

int main() {
    string a, b;
    cin >> a >> b;
    for (int len = 1; len <= (int)a.size(); ++len)
        for (int i = 0; i + len <= (int)a.size(); ++i) {
            string p = a.substr(i, len);
            if (occurrences(a, p) == 1 && occurrences(b, p) == 1) {
                cout << len << '\n';
                return 0;
            }
        }
    cout << -1 << '\n';
    return 0;
}
