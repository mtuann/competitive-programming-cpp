// Brute force for CSES 2107 String Functions: z[i] and pi[i] straight from their definitions,
// O(n^2) and O(n^3). Fine for the small and edge inputs of stringfunctions.gen.cpp.
#include <iostream>
#include <string>
#include <vector>
using namespace std;

int main() {
    string s;
    cin >> s;
    int n = (int)s.size();
    vector<int> z(n, 0), pi(n, 0);
    for (int i = 1; i < n; ++i)
        while (i + z[i] < n && s[z[i]] == s[i + z[i]]) ++z[i];
    for (int i = 0; i < n; ++i)
        for (int k = i; k >= 1; --k)
            if (s.substr(0, k) == s.substr(i - k + 1, k)) {
                pi[i] = k;
                break;
            }
    for (int i = 0; i < n; ++i) cout << z[i] << (i + 1 < n ? ' ' : '\n');
    for (int i = 0; i < n; ++i) cout << pi[i] << (i + 1 < n ? ' ' : '\n');
    return 0;
}
