// Brute force for CSES Counting Patterns: for each pattern, compare it with the text at every position.
// O(n * total pattern length); small tests only.
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s, p;
    int k;
    cin >> s >> k;
    while (k--) {
        cin >> p;
        int c = 0;
        for (size_t i = 0; i + p.size() <= s.size(); ++i)
            if (s.compare(i, p.size(), p) == 0) ++c;
        cout << c << '\n';
    }
    return 0;
}
