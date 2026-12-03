// Brute force for CSES 2072 Cut and Paste: std::string, each operation rebuilds the string, O(nm).
#include <iostream>
#include <string>
using namespace std;

int main() {
    int n, m;
    string s;
    cin >> n >> m >> s;
    while (m--) {
        int a, b;
        cin >> a >> b;
        s = s.substr(0, a - 1) + s.substr(b) + s.substr(a - 1, b - a + 1);
    }
    cout << s << '\n';
    return 0;
}
