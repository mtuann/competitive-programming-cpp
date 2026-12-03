// Brute force for CSES 1111 Longest Palindrome: test every substring s[l..r] directly, O(n^3), and print
// the first longest one. Obviously correct; fine for the small and edge inputs of longestpalindrome.gen.cpp.
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    cin >> s;
    int n = (int)s.size(), best_l = 0, best_len = 1;
    for (int l = 0; l < n; ++l)
        for (int r = l; r < n; ++r) {
            bool pal = true;
            for (int a = l, b = r; a < b; ++a, --b)
                if (s[a] != s[b]) pal = false;
            if (pal && r - l + 1 > best_len) best_len = r - l + 1, best_l = l;
        }
    cout << s.substr(best_l, best_len) << '\n';
    return 0;
}
