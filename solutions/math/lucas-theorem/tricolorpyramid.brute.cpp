// Brute force for Tricolor Pyramid: build every row of the pyramid with the rule itself. O(N^2).
#include <iostream>
#include <string>
using namespace std;
int main() {
    int n;
    string s;
    cin >> n >> s;
    while (s.size() > 1) {
        string t;
        for (size_t i = 0; i + 1 < s.size(); ++i) {
            char a = s[i], b = s[i + 1];
            if (a == b) t += a;
            else for (char c : string("BWR")) if (c != a && c != b) t += c;
        }
        s = t;
    }
    cout << s << '\n';
}
