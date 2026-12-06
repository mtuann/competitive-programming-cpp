// Brute force for CSES 1110 Minimal Rotation: build every rotation and keep the smallest, O(n^2).
// Obviously correct; fine for the small and edge inputs of minimalrotation.gen.cpp (n <= 2000).
#include <iostream>
#include <string>
using namespace std;

int main() {
    string s;
    cin >> s;
    int n = (int)s.size();
    string best = s;
    for (int r = 1; r < n; ++r) {
        string t = s.substr(r) + s.substr(0, r);
        if (t < best) best = t;
    }
    cout << best << '\n';
    return 0;
}
