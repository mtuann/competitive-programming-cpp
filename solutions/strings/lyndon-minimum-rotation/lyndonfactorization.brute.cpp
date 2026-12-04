// Brute force for Library Checker Lyndon Factorization: the first factor is the longest prefix that is a
// Lyndon word (strictly smaller than every proper suffix, checked letter by letter); cut it and repeat.
// O(n^3) in the worst case: fine for the small and edge inputs of lyndonfactorization.gen.cpp (n <= 300).
#include <iostream>
#include <string>
using namespace std;

bool is_lyndon(const string &s, int a, int b) {  // s[a, b)
    for (int q = a + 1; q < b; ++q) {
        // compare suffix s[q, b) with the whole word s[a, b)
        int len = b - q, x = 0;
        while (x < len && s[q + x] == s[a + x]) ++x;
        if (x == len) return false;              // the suffix is a prefix: smaller, not Lyndon
        if (s[q + x] < s[a + x]) return false;   // the suffix is smaller
    }
    return true;
}

int main() {
    string s;
    cin >> s;
    int n = (int)s.size(), pos = 0;
    cout << 0;
    while (pos < n) {
        int best = pos + 1;
        for (int e = pos + 1; e <= n; ++e)
            if (is_lyndon(s, pos, e)) best = e;
        pos = best;
        cout << ' ' << pos;
    }
    cout << '\n';
    return 0;
}
