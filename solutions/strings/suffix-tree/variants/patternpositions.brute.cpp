// Brute force for Pattern Positions: std::string::find for every pattern, O(n * |p|) each.
#include <iostream>
#include <string>
using namespace std;

int main() {
    string text, p;
    int k;
    cin >> text >> k;
    while (k--) {
        cin >> p;
        size_t pos = text.find(p);
        cout << (pos == string::npos ? -1 : (long long)pos + 1) << '\n';
    }
    return 0;
}
