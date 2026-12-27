// Brute force for CSES 1755 Palindrome Reorder: try every different order of the letters, stop at a palindrome.
// Up to n! orders: only for short strings (n <= 10 or so), but obviously correct.
#include <algorithm>
#include <iostream>
#include <string>

using namespace std;

int main() {
    string s;
    cin >> s;
    sort(s.begin(), s.end());
    do {
        string t = s;
        reverse(t.begin(), t.end());
        if (s == t) {
            cout << s << '\n';
            return 0;
        }
    } while (next_permutation(s.begin(), s.end()));
    cout << "NO SOLUTION\n";
    return 0;
}
