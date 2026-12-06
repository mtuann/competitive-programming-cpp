// Brute force for CSES 1733 Finding Periods (copy for variants/findingperiods.cpp): test every p from the definition s[i] == s[i + p],
// O(n^2). Obviously correct; fine for the small and edge inputs of findingperiods.gen.cpp.
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    cin >> s;
    int n = (int)s.size();
    bool first = true;
    for (int p = 1; p <= n; ++p) {
        bool ok = true;
        for (int i = 0; i + p < n && ok; ++i) ok = s[i] == s[i + p];
        if (ok) {
            cout << (first ? "" : " ") << p;
            first = false;
        }
    }
    cout << '\n';
    return 0;
}
