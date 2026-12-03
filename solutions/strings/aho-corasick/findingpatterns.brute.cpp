// Brute force for CSES 2102 Finding Patterns: for each pattern, "YES" when text.find(p) succeeds, else "NO".
// O(k * n * m); obviously correct; fine for the small and edge inputs of findingpatterns.gen.cpp.
#include <iostream>
#include <string>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    string text;
    int k;
    cin >> text >> k;
    for (int q = 0; q < k; ++q) {
        string p;
        cin >> p;
        cout << (text.find(p) != string::npos ? "YES" : "NO") << '\n';
    }
    return 0;
}
