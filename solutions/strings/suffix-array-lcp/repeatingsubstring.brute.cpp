// Brute force for CSES 2106 Repeating Substring: for each length from n - 1 down to 1, compare every
// pair of starting positions directly, O(n^4) in the worst case, and print the first repeated substring
// of the largest length (or -1). Obviously correct; fine for the small and edge inputs of
// repeatingsubstring.gen.cpp.
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    cin >> s;
    int n = (int)s.size();
    for (int len = n - 1; len >= 1; --len)
        for (int a = 0; a + len <= n; ++a)
            for (int b = a + 1; b + len <= n; ++b)
                if (s.compare(a, len, s, b, len) == 0) {
                    cout << s.substr(a, len) << '\n';
                    return 0;
                }
    cout << -1 << '\n';
    return 0;
}
