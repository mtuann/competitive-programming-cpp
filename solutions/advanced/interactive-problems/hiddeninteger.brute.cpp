// Brute force for CSES 3112 Hidden Integer: ask y = 1, 2, 3, ... until the reply is NO; that y is x.
// Uses x questions, so it is run only on small x against the interactor with --no-limit (see the note).
#include <iostream>
#include <string>
using namespace std;

int main() {
    for (int y = 1;; ++y) {
        cout << "? " << y << endl;
        string reply;
        if (!(cin >> reply)) return 0;
        if (reply == "NO") {
            cout << "! " << y << endl;
            return 0;
        }
    }
}
